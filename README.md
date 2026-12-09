# 【「国模一哥」？不，是「双剑合璧」！小大老师和阶跃星辰一起协力攀越高峰！】

![小大老师与阶跃星辰在同一工作台装配界面与机构](media/cover.jpg)

一张年画、一把鲁班锁、一座地下设施。三题都由 MiniMax M4 做前端、Step 5 写后端。这里是视频里实际运行的三个作品，以及两位搭档从接题、分工到返修的公开对话。

## 视频与下载

[看实机合片](https://github.com/nibushiyigeren123-bot/minimax-step-frontend-trio/releases/download/v1.0.0/dual-blades.mp4) · [下载试玩源码、公开对话和积分明细](https://github.com/nibushiyigeren123-bot/minimax-step-frontend-trio/releases/download/v1.0.0/source-dialogues-credits.zip) · [查看封面](https://github.com/nibushiyigeren123-bot/minimax-step-frontend-trio/releases/download/v1.0.0/cover-16x9.jpg) · [查看本次 Release](https://github.com/nibushiyigeren123-bot/minimax-step-frontend-trio/releases/tag/v1.0.0)

[制作人与 Codex 的选题对话](conversations/editorial/README.md) · [Gemini 4 Hydrogen 的封面与配乐讨论](conversations/editorial/封面与配乐.md) · [音乐与封面的制作署名](media/README.md)

解压后进 `demos` 下的作品目录。装有 Python 3 的 Windows 电脑可双击 `start.cmd`；也可在该目录运行 `python server.py`。随后用浏览器打开下列本机地址。三个作品都可以离线运行；《榫间》需要支持 WebGL 2 的浏览器。

## 三题怎么玩

| 作品 | 第一次试什么 | 启动与回放 | 公开制作对话 |
| --- | --- | --- | --- |
| **莲年有余** | 给朱红向右错一格，揭纸看它怎样越过墨线。片中印样还可重放印黄、撤黄。 | [印坊说明](demos/nianhua-printshop/README.md) · [8847](http://127.0.0.1:8847/) | [22 轮接力](conversations/nianhua-printshop/README.md) |
| **榫间** | A 沿 +X 推一格，再推会撞上 C；转过去看挡在哪里。试着把四件都拆出来。 | [木工案说明](demos/sunjian-workbench/README.md) · [8848](http://127.0.0.1:8848/) | [26 轮接力](conversations/sunjian-workbench/README.md) |
| **地下信标** | 先扫出控制室 C，再进门启动返程倒数。回放第一帧，后面见过的地形仍是未知。 | [描迹仪说明](demos/underground-beacon/README.md) · [8849](http://127.0.0.1:8849/) | [17 轮接力](conversations/underground-beacon/README.md) |

## 用了多少模型积分

制作共 **65 次 WorkBuddy 调用、314.05 免费积分**。MiniMax M4 用了 **299.28**，Step 5 用了 **14.77**。[积分总表](credits/README.md)和[逐笔清单](credits/calls.csv)能按同一个公开序号查到任务与回件，空回件和截断也保留。

## 题目和素材来源

- **莲年有余：**选题参考了[《年画印坊》公开设计稿](https://github.com/zerox-core/Art/blob/1d58900782f1239c2854269e7550baf94b574937/web_mock/2026-08-19_年画印坊_nianhua-printworks/设计规范.md)。本作改用鲤鱼、莲叶和三块色版，由 M4 绘制、Step 5 实现印样存取与重放。
- **榫间：**取自望月星逸《AI 十项全能》里的[第 01 副鲁班锁](demos/sunjian-workbench/reference/README.md)（MIT）；浏览器中的三维渲染由 [Three.js r170](demos/sunjian-workbench/public/vendor/LICENSE-three.txt)（MIT）提供。
- **地下信标：**玩法改编自 CodinGame 的 [The Labyrinth](https://www.codingame.com/training/hard/the-labyrinth)，改为手动探路，使用原创设施地图。参见[规则与改编](demos/underground-beacon/reference/rules.md)。
