import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // ==========================================
  // Mock Driver Bridge (Simulating C++/Rust Backend)
  // ==========================================
  let driverState = {
    isLoaded: true,
    isClicking: false,
    mode: 'hardware',
    health: 100,
    uptime: 0,
    lastAction: 'none'
  };

  let systemLogs: { time: string, level: 'info' | 'warn' | 'error' | 'success', message: string }[] = [
    { time: new Date().toLocaleTimeString(), level: 'success', message: '虚拟驱动内核模块加载成功 (Ring 0)' },
    { time: new Date().toLocaleTimeString(), level: 'info', message: '正在监听系统输入子系统...' },
    { time: new Date().toLocaleTimeString(), level: 'info', message: '驱动特征码已动态重构，当前特征: 0x' + Math.random().toString(16).slice(2, 10).toUpperCase() }
  ];

  // Simulate driver uptime and health fluctuations
  setInterval(() => {
    driverState.uptime += 1;
    if (driverState.isClicking) {
      driverState.health = Math.max(95, driverState.health - (Math.random() * 0.05));
    } else {
      driverState.health = Math.min(100, driverState.health + 0.01);
    }
  }, 1000);

  const addLog = (level: 'info' | 'warn' | 'error' | 'success', message: string) => {
    systemLogs.unshift({ time: new Date().toLocaleTimeString(), level, message });
    if (systemLogs.length > 50) systemLogs.pop();
  };

  // Get system logs
  app.get("/api/driver/logs", (req, res) => {
    res.json(systemLogs);
  });

  // Check driver status
  app.get("/api/driver/status", (req, res) => {
    res.json(driverState);
  });

  // Start AutoClicker
  app.post("/api/driver/start", (req, res) => {
    const { type, interval, engine } = req.body;
    driverState.isClicking = true;
    driverState.mode = engine === 'driver' ? 'hardware (Ring 0)' : 'software (Ring 3)';
    
    const ioctlCode = engine === 'driver' ? '0x222000' : 'N/A';
    addLog('success', `启动连点器: ${type === 'left' ? '左键' : '右键'}, 间隔 ${interval}ms`);
    if (engine === 'driver') {
      addLog('info', `[IOCTL] 发送控制码 ${ioctlCode} 至 \Device\SuperMouseDriver`);
      addLog('info', '正在应用内核级输入混淆算法...');
    }
    
    res.json({ success: true, state: driverState });
  });

  // Stop AutoClicker
  app.post("/api/driver/stop", (req, res) => {
    driverState.isClicking = false;
    addLog('info', '停止连点器，释放驱动句柄');
    res.json({ success: true, state: driverState });
  });

  // Run Macro
  app.post("/api/driver/macro/start", (req, res) => {
    const { macroId, engine } = req.body;
    driverState.isClicking = true;
    driverState.mode = engine === 'driver' ? 'hardware (Ring 0)' : 'software (Ring 3)';
    
    addLog('success', `开始执行宏指令: ID ${macroId}`);
    if (engine === 'driver') {
      addLog('info', '[Kernel] 正在注入指令序列到系统输入队列');
    }
    
    res.json({ success: true, state: driverState });
  });

  // Stop Macro
  app.post("/api/driver/macro/stop", (req, res) => {
    driverState.isClicking = false;
    addLog('info', '停止宏指令执行');
    res.json({ success: true, state: driverState });
  });

  // Rebuild Driver Signature
  app.post("/api/driver/rebuild", (req, res) => {
    addLog('warn', '正在卸载当前内核模块...');
    addLog('info', '正在重新生成随机特征码序列...');
    setTimeout(() => {
      const newSig = '0x' + Math.random().toString(16).slice(2, 10).toUpperCase();
      addLog('success', `驱动特征码重构完成，新特征: ${newSig}`);
      addLog('success', '内核模块已重新加载');
      res.json({ success: true, signature: newSig });
    }, 1500);
  });

  // ==========================================
  // Vite Middleware for Development
  // ==========================================
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`\n🚀 Local Bridge Server running on http://localhost:${PORT}`);
    console.log(`🛡️  Virtual Mouse Driver Status: LOADED\n`);
  });
}

startServer();
