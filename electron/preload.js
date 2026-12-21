const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("rapgenius", {
  saveStudio(folder, files) {
    return ipcRenderer.invoke("save-studio", folder, files);
  },
  openStudio() {
    return ipcRenderer.invoke("open-studio");
  },
});
