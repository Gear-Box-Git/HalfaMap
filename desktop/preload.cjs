'use strict';
/** Everything the page may ask of the computer. The shape is described in src/net/bridge.ts. */
const { contextBridge, ipcRenderer } = require('electron');
let hear = () => {};
ipcRenderer.on('lan', (_, e) => hear(e));
contextBridge.exposeInMainWorld('halfamap', {
  desktop: true, platform: process.platform,
  version: process.argv.find(a => a.startsWith('--halfamap-version='))?.slice(19) ?? '',
  lan: {
    start: (key, nearby) => ipcRenderer.invoke('lan.start', key, !!nearby), find: () => ipcRenderer.invoke('lan.find'), stop: () => ipcRenderer.invoke('lan.stop'),
    send: (id, text) => ipcRenderer.send('lan.send', id, text), drop: id => ipcRenderer.send('lan.drop', id),
    on: f => { hear = f; },
  },
  files: { read: n => ipcRenderer.invoke('files.read', n), write: (n, t) => ipcRenderer.invoke('files.write', n, t), remove: n => ipcRenderer.invoke('files.remove', n) },
  fullscreen: on => ipcRenderer.invoke('fullscreen', on),
  awake: on => ipcRenderer.send('awake', !!on),
  quit: () => ipcRenderer.send('quit'),
});
