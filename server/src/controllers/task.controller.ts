import { Request, Response, NextFunction } from 'express';
import * as taskService from '../services/task.service';

import { Activity } from '../models/activity.model';
import { UserModel } from '../models/user.model';
import { Task } from '../types';
import { AuthRequest } from '../middleware/auth';
import { ProjectMemberModel } from '../models/project-member.model';
import { getProjectsForUser } from '../services/project.service';

async function notify(req: Request, projectId: string, event: string, data: unknown) {
  const io = req.app.get('io');
  if (!io) return;
  const members = await ProjectMemberModel.find({ projectId }).lean();
  if (members.length) io.to(members.map(m => 'user:' + m.userId)).emit(event, data);
}

async function record(req: AuthRequest, task: Task, kind: 'change' | 'comment', text: string) {
  const actorId = req.user!.userId;
  const user = await UserModel.findById(actorId).select('name').lean();
  const recipients = await ProjectMemberModel.distinct('_id',{projectId:task.projectId,userId:{$ne:actorId}});
  const stored = await Activity.create({taskId:task.id, actorId, actor:user?.name || 'Member', kind, text,
    title:task.title,projectId:task.projectId,recipients});
  const { recipients: hidden, readBy, ...entry } = stored.toObject();
  await notify(req, String(task.projectId), 'task:activity', entry);
  return entry;
}

export async function activity(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const task = res.locals.task;
    if (req.method === 'POST') {
      const text = req.body?.text;
      if (typeof text !== 'string' || !text.trim() || text.length > 2000) {
        return res.status(400).json({message:'Enter a comment of up to 2000 characters'});
      }
      return res.status(201).json(await record(req,task,'comment',text.trim()));
    }
    res.json(await Activity.find({taskId:task.id}).sort({_id:-1}).limit(50).lean());
  } catch (error) { next(error); }
}

export async function listTasks(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const projects = await getProjectsForUser(req.user!.userId);
    const ids = projects.map(p => p.id).filter(id =>
      req.query.projectId === undefined || req.query.projectId === id);
    res.json(await taskService.listTasks(ids));
  } catch (error) { next(error); }
}

export async function checkTaskAccess(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const task = await taskService.getTaskById(req.params.id);
    if (!task || !await ProjectMemberModel.exists({ projectId: task.projectId, userId: req.user!.userId })) {
      return res.status(404).json({ message: 'Task not found' });
    }
    res.locals.task = task;
    next();
  } catch (error) { next(error); }
}

export async function createTask(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { title, description, status, priority, projectId, assigneeId, dueDate, position } = req.body;
    if (!title || !projectId) {
      return res.status(400).json({ message: 'title and projectId are required' });
    }
    if (typeof projectId !== 'string' || !/^[a-f0-9]{24}$/i.test(projectId) ||
        !await ProjectMemberModel.exists({ projectId, userId: req.user!.userId })) {
      return res.status(403).json({ message: 'Access denied' });
    }
    const createdBy = req.user?.userId || '';
    const taskData = {
      title,
      description: description || '',
      status: status || 'Todo',
      priority: priority || 'Medium',
      projectId,
      assigneeId: assigneeId || null,
      dueDate: dueDate || null,
      createdBy,
      position: position ?? 0,
    };
    const task = await taskService.createTask(taskData as any);
    await notify(req, String(task.projectId), 'task:created', task);
    res.status(201).json(task);
  } catch (error) { next(error); }
}

export async function updateTask(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const items = req.body?.subtasks;
    if (items !== undefined && (!Array.isArray(items) || items.length > 100 ||
        items.some(item => typeof item?.title !== 'string' || !item.title.trim() ||
          item.title.length > 200 || typeof item.done !== 'boolean'))) {
      return res.status(400).json({ message: 'Invalid checklist' });
    }
    const fields = ['subtasks', 'title', 'description', 'status', 'priority', 'assigneeId', 'dueDate', 'position'];
    const changes = Object.fromEntries(Object.entries(req.body ?? {}).filter(([key]) => fields.includes(key)));
    const task = await taskService.updateTask(req.params.id, changes);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    await notify(req, String(task.projectId), 'task:updated', task);
    const action = task.status === res.locals.task.status ? 'Edited task' : 'Moved to ' + task.status;
    await record(req,task,'change',action).catch(() => console.warn('Activity write failed'));
    res.json(task);
  } catch (error) { next(error); }
}

export async function deleteTask(req: Request, res: Response, next: NextFunction) {
  try {
    const deleted = await taskService.deleteTask(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Task not found' });
    await Activity.deleteMany({taskId:req.params.id});
    await notify(req, String(res.locals.task.projectId), 'task:deleted', { id: req.params.id });
    res.status(204).end();
  } catch (error) { next(error); }
}
