import { makeAutoObservable } from "mobx";
import { ProjectStore } from "./ProjectStore";
import { TaskStore } from "./TaskStore";
import { AuthStore } from "./AuthStore";
import { UIStore } from "./UIStore";

export class RootStore {
  authStore: AuthStore;
  projectStore: ProjectStore;
  taskStore: TaskStore;
  uiStore: UIStore;

  constructor() {
    makeAutoObservable(this);

    this.authStore = new AuthStore(this);
    this.projectStore = new ProjectStore(this);
    this.taskStore = new TaskStore(this);
    this.uiStore = new UIStore(this);
  }
}

// Create singleton instance - only on client side
let rootStore: RootStore | null = null;

export function getRootStore(): RootStore {
  // Only create store on client side
  if (typeof window === "undefined") {
    throw new Error("RootStore should only be accessed on the client side");
  }

  if (!rootStore) {
    rootStore = new RootStore();
  }
  return rootStore;
}
