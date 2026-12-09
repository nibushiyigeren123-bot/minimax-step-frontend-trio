# 榫间

拖动场景，从侧面看榫肩在哪里卡住。选中木件和方向，拖「试推柄」先试；松手归位，按「推一格」才记步。要取出，整件木头沿所选方向都得畅通。

[实机合片与封面](../../README.md#视频与下载)

## 开一局

1. 解压发布资料包或克隆仓库后，在本目录双击 [start.cmd](start.cmd)，或运行 `python -B -u server.py`。需要 Python 3 和支持 WebGL 2 的浏览器；Three.js 已随包放在本地。
2. 打开 [木工案](http://127.0.0.1:8848/)。看到四件木头、步数为 0，就可以试推；若 8848 已有服务，用本目录的替代启动命令：

   ```powershell
   python -B -u -c "from server import Handler, ThreadingHTTPServer; ThreadingHTTPServer(('127.0.0.1',18848),Handler).serve_forever()"
   ```

   然后打开 [18848 木工案](http://127.0.0.1:18848/)。
3. 加载失败时看启动终端的错误。按 Ctrl+C 或关闭窗口即可停止本次服务；重启会清空旧局面。

## 看一次碰撞

选 A，沿 +X 连推两次。第一推计一步；第二推被 C 挡住，接触格为 `(4,1,2)`，步数仍为 1。「撤销」把 A 送回原位，步数恢复为 0。还有一份[九步拆卸与体素核对](qa/route.md)，含解法。

原题数据及许可见[第 01 副鲁班锁](reference/README.md)；渲染使用 [Three.js r170（MIT）](public/vendor/LICENSE-three.txt)。MiniMax M4 写交互与三维场景，Step 5 写拆装状态和碰撞服务。详见[逐笔积分](../../credits/README.md)。
