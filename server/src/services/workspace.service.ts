import { UserModel } from '../models/user.model';
import mongoose from 'mongoose';
import { WorkspaceModel } from '../models/workspace.model';
import { Workspace } from '../types';

export async function getAllWorkspaces(userId: string): Promise<Workspace[]> {
  const user = await UserModel.findById(userId).lean();
  if (!user) return [];
  const docs = await WorkspaceModel.find({ $or: [{ _id: user.workspaceId }, { ownerId: userId }] }).sort({ createdAt: 1 }).lean().exec();
  return docs.map(doc => ({ ...doc, id: (doc as any)._id.toString() })) as Workspace[];
}

export async function getWorkspaceById(id: string): Promise<Workspace | null> {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await WorkspaceModel.findById(id).lean().exec();
  if (!doc) return null;
  return { ...doc, id: (doc as any)._id.toString() } as Workspace;
}

export async function createWorkspace(data: Pick<Workspace, 'name' | 'imageUrl'> & { ownerId: string }): Promise<Workspace> {
  const doc = await WorkspaceModel.create(data);
  return { ...doc.toObject(), id: doc._id.toString() } as Workspace;
}

export async function updateWorkspace(id: string, data: Partial<Workspace>): Promise<Workspace | null> {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  const doc = await WorkspaceModel.findByIdAndUpdate(
    id, data, { returnDocument: 'after', runValidators: true }
  ).lean().exec();
  if (!doc) return null;
  return { ...doc, id: (doc as any)._id.toString() } as Workspace;
}

export async function deleteWorkspace(id: string): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(id)) return false;
  const result = await WorkspaceModel.findByIdAndDelete(id).exec();
  return !!result;
}
