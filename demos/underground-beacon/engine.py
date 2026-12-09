def run_frames(terrain, actions):
    height = len(terrain)
    width = len(terrain[0]) if height else 0
    grid = [list(row) for row in terrain]
    start = next(([r, c] for r in range(height) for c in range(width)
                  if grid[r][c] == 'T'), None)
    if start is None:
        raise ValueError('terrain must contain T')
    pos = list(start)
    phase = 'explore'
    alarm = None
    turn = 0
    known_rows = [['?'] * width for _ in range(height)]
    directions = {'U': (-1, 0, '上'), 'R': (0, 1, '右'),
                  'D': (1, 0, '下'), 'L': (0, -1, '左')}

    def frame(event, visible):
        known = sum(ch != '?' for row in known_rows for ch in row)
        return {'turn': turn, 'pos': list(pos),
                'rows': [''.join(row) for row in known_rows],
                'visible': [list(p) for p in visible], 'phase': phase,
                'alarm': alarm, 'known': known, 'event': event}

    def scan(event):
        visible = []
        for r in range(max(0, pos[0] - 2), min(height, pos[0] + 3)):
            for c in range(max(0, pos[1] - 2), min(width, pos[1] + 3)):
                known_rows[r][c] = grid[r][c]
                visible.append([r, c])
        return frame(event, visible)

    frames = [scan('开始探索')]
    for action in actions:
        if turn >= 1200 or phase in ('won', 'lost'):
            break
        if not isinstance(action, str) or action not in directions:
            continue
        dr, dc, name = directions[action]
        nr, nc = pos[0] + dr, pos[1] + dc
        turn += 1
        if nr < 0 or nr >= height or nc < 0 or nc >= width or grid[nr][nc] == '#':
            phase = 'lost'
            frames.append(scan('撞墙失联：' + name + '侧没有通路'))
            break
        pos = [nr, nc]
        cell = grid[nr][nc]
        if alarm is not None:
            alarm -= 1
        if cell == 'C' and phase == 'explore':
            phase = 'return'
            alarm = 12
            event = '进入控制室，启动12拍返程倒计时'
        else:
            event = '向' + name + '移动一格'
        if phase == 'return' and cell == 'T':
            phase = 'won'
            event = '最后一拍抵达传送点，撤离成功' if alarm == 0 else '已抵达传送点，撤离成功'
        elif alarm is not None and alarm <= 0:
            phase = 'lost'
            event = '返程倒计时归零，尚未返回起点，失联'
        elif turn >= 1200:
            phase = 'lost'
            event = '行动能源用尽，信号中断'
        frames.append(scan(event))
    return frames
