# 拟人化录制播放修复总结

## 问题 1: 多余的鼠标轨迹显示

### 原因
在播放轨迹时，`displayPoints` 显示的是**整个轨迹**，而不是只显示到当前播放位置的轨迹。这导致在播放开始前就显示了完整的轨迹。

### 修复
```javascript
// 修复前：显示整个轨迹
displayPoints = playbackPoints.map(p => ({...}));

// 修复后：只显示到当前播放位置的轨迹
displayPoints = playbackPoints.slice(0, playbackIndex + 1).map(p => ({...}));
```

## 问题 2: 播放速度过快

### 原因
`playbackIndex` 在每次 `draw()` 调用时都会增加 1。由于 `requestAnimationFrame` 每秒调用 60 次，这导致轨迹播放速度是正常速度的 60 倍。

### 修复
1. **使用 useRef 保存播放状态** - 避免在每次 draw 调用时重置
2. **每 3 帧推进一个点** - 控制播放速度

```javascript
// 修复前：每帧增加 1
playbackIndex++;

// 修复后：每 3 帧增加 1（约 20fps 播放速度）
if (animationRef.current % 3 === 0) {
  playbackStateRef.current.index++;
}
```

## 问题 3: 鼠标移动命令没有被正确执行

### 原因
IPC 处理器 `mouse-move` 没有被注册。这是因为 Electron 应用在开发模式下需要重新启动才能加载新的 IPC 处理器。

### 修复
重新启动开发服务器，确保 `electron/main.cjs` 中的 IPC 处理器被正确注册。

## 代码修改

### src/App.tsx - RecordingTab 组件

#### 1. 添加 playbackStateRef
```javascript
const playbackStateRef = useRef({ index: 0, lastX: -Infinity, lastY: -Infinity });
```

#### 2. 重置播放状态
```javascript
// 重置播放状态当切换轨迹时
if (playingId !== null) {
  playbackStateRef.current = { index: 0, lastX: -Infinity, lastY: -Infinity };
}
```

#### 3. 修复 displayPoints
```javascript
// 只显示到当前播放位置的轨迹（不显示多余的轨迹）
displayPoints = playbackPoints.slice(0, playbackIndex + 1).map(p => ({
  x: offsetX + (p.x - minX) * scale,
  y: offsetY + (p.y - minY) * scale
}));
```

#### 4. 控制播放速度
```javascript
// 每 3 帧推进一个点（控制播放速度）
if (animationRef.current % 3 === 0) {
  playbackStateRef.current.index++;
}
```

## 测试步骤

1. **启动应用**
   ```bash
   npm run dev
   ```

2. **录制轨迹**
   - 进入"拟人化录制"标签
   - 按 F11 开始录制
   - 移动鼠标
   - 按 F11 停止录制

3. **播放轨迹**
   - 按 F9 播放
   - **观察**：
     - ✅ 轨迹逐步显示（不是一开始就显示完整轨迹）
     - ✅ 播放速度正常（不是超快速）
     - ✅ 物理鼠标光标真实移动

## 预期结果

✅ **轨迹逐步显示** - 只显示到当前播放位置的轨迹
✅ **播放速度正常** - 约 20fps 的播放速度
✅ **物理鼠标移动** - 使用 robotjs 的 Windows SendInput API
✅ **无多余轨迹** - 播放前不显示完整轨迹

## 相关文件

- `src/App.tsx` - RecordingTab 组件修复
- `electron/main.cjs` - IPC 处理器（mouse-move）
- `electron/preload.cjs` - IPC 桥接

## 状态

✅ **COMPLETE** - 所有问题已修复
