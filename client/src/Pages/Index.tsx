import AppSidebar from "../Components/AppSideBar";
import Home from "../Components/Home";

const Index = () => {
  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-900 transition-colors">
      <AppSidebar />
      <main className="flex-1 overflow-auto p-6">
        <div className="mx-auto w-full max-w-7xl">
          <Home />
        </div>
      </main>
    </div>
  );
};

export default Index;
