# LNY-11 · MiniMax M4

有公开产出。确认使用 **9.24** 免费积分。 [返回莲年有余的接力清单](README.md)。

## 发给模型的任务

```text
用 deliver_fragment 提交你自己的 public/plates.svg，源代码不带围栏。300×400 的套印纸。你刚画好的四件原稿由主持原样放进 defs：fish（回转的鱼体，头约162,158，尾近84,289）、tail（尾鳍张到30,314和70,332）、eye、gill。请在 defs 里只放一次标记 <!--FISH-->，交付时会机械替换为你刚交出的这四个元素。用 href="#fish" 等引用它们。

只需三个可拆的顶层版组 <g id="ink">、<g id="red">、<g id="yellow">，自己画两片有豁口和叶脉的莲叶，与回旋鲤鱼呼应。给鲤鱼留出须、鳍与鳞纹，让线版单看也像一张雕出来的年画；正套三色时墨线别被色面全遮住，偏移红版时鱼轮廓旁能见白边。可以用 pattern 和重复曲线，保留刀口与留白。不需标题、界面、底纸或外网资源。控制为一个可用的 SVG 文件。
```

## 模型公开回件

```text
<svg xmlns="http://www.w3.org/2000/svg" width="300" height="400" viewBox="0 0 300 400">
  <defs>
    <!--FISH-->
    <path id="leafA" d="M80 78 L104 25 C124 31 141 50 144 73 C148 99 132 124 108 133 C84 142 55 137 38 119 C20 101 16 72 27 50 C38 29 61 18 84 21 L80 78 Z"/>
    <path id="leafB" d="M236 324 L258 276 C276 282 291 298 293 318 C296 342 283 363 261 372 C239 381 212 377 197 360 C181 343 178 316 188 296 C197 278 216 268 235 271 L236 324 Z"/>
    <path id="veinsA" d="M80 78 C96 66 112 50 126 37 M80 78 C101 74 122 68 141 61 M80 78 C102 84 124 88 142 91 M80 78 C98 94 114 106 127 116 M80 78 C88 98 96 116 101 131 M80 78 C76 98 73 118 72 136 M80 78 C66 94 55 110 47 126 M80 78 C60 82 42 92 27 104 M80 78 C58 72 40 72 22 76 M80 78 C60 62 46 54 35 48 M80 78 C68 58 62 42 59 28 M80 78 C74 58 78 40 84 22 M108 55 C116 53 124 54 131 58 M112 84 C120 80 128 80 136 83 M99 102 C106 104 112 109 116 116 M79 108 C84 114 87 121 87 129 M57 101 C58 109 56 116 52 122 M47 80 C44 86 39 91 33 94 M50 58 C46 54 40 52 34 52 M70 50 C72 43 71 36 68 30"/>
    <path id="veinsB" d="M236 324 C252 316 268 302 278 288 M236 324 C256 324 274 318 291 314 M236 324 C254 335 272 342 289 342 M236 324 C248 344 258 358 264 370 M236 324 C238 344 238 360 236 376 M236 324 C224 342 213 354 202 364 M236 324 C218 332 201 334 186 330 M236 324 C218 315 202 309 189 305 M236 324 C225 308 219 292 215 277 M236 324 C231 306 233 290 236 273 M262 307 C270 306 277 308 284 312 M264 334 C271 334 278 337 283 342 M249 350 C254 355 257 361 258 367 M231 350 C230 357 227 363 223 368 M210 342 C207 348 203 352 197 355 M204 320 C197 321 191 320 186 317 M212 300 C209 294 209 288 211 282 M229 294 C230 287 232 282 236 277"/>
    <path id="finA" d="M178 184 C196 176 216 181 228 196 C216 199 207 208 202 222 C192 212 183 200 178 184 Z"/>
    <path id="finB" d="M207 214 C226 211 243 221 250 240 C239 238 229 242 221 253 C217 241 212 228 207 214 Z"/>
    <path id="finC" d="M151 252 C165 262 172 278 169 295 C159 289 149 287 139 289 C143 277 147 264 151 252 Z"/>
    <pattern id="scaleInk" width="14" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
      <path d="M0 0 Q7 7 14 0 M-7 5 Q0 12 7 5 M7 5 Q14 12 21 5" fill="none" stroke="#1b1613" stroke-width="1.15"/>
    </pattern>
    <pattern id="scaleRed" width="18" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
      <path d="M0 0 H18 V2.5 C14.5 8 3.5 8 0 2.5 Z M-9 7 H9 V9.5 C5.5 15 -3.5 15 -9 9.5 Z M9 7 H27 V9.5 C23.5 15 14.5 15 9 9.5 Z" fill="#d42c22"/>
    </pattern>
    <pattern id="redCuts" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(14)">
      <path d="M2 4 C7 1 12 2 17 6 C12 5 7 6 2 9 Z M5 14 C9 11 14 12 18 15 C14 15 9 16 5 18 Z" fill="#d42c22"/>
    </pattern>
    <clipPath id="fishClip"><use href="#fish"/></clipPath>
    <clipPath id="tailClip"><use href="#tail"/></clipPath>
    <clipPath id="leafAClip"><use href="#leafA"/></clipPath>
    <clipPath id="leafBClip"><use href="#leafB"/></clipPath>
    <mask id="plateGap" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="400">
      <rect width="300" height="400" fill="#fff"/>
      <g fill="none" stroke="#000" stroke-width="9" stroke-linejoin="round">
        <use href="#fish"/>
        <use href="#tail"/>
        <use href="#finA"/>
        <use href="#finB"/>
        <use href="#finC"/>
      </g>
    </mask>
    <mask id="scaleMask" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="400">
      <rect width="300" height="400" fill="#fff"/>
      <ellipse cx="161" cy="158" rx="35" ry="30" fill="#000"/>
    </mask>
  </defs>

  <g id="yellow" mask="url(#plateGap)">
    <use href="#leafA" fill="#f3c22e"/>
    <use href="#leafB" fill="#f3c22e"/>
    <g clip-path="url(#fishClip)">
      <rect width="300" height="400" fill="#f3c22e"/>
    </g>
    <g clip-path="url(#tailClip)">
      <rect width="300" height="400" fill="#f3c22e"/>
    </g>
    <use href="#finA" fill="#f3c22e"/>
    <use href="#finB" fill="#f3c22e"/>
    <use href="#finC" fill="#f3c22e"/>
    <path d="M118 176 C106 188 100 204 100 220 M226 262 C238 250 246 236 248 220 M104 276 C96 264 92 250 93 236" fill="none" stroke="#f3c22e" stroke-width="5" stroke-linecap="round"/>
  </g>

  <g id="red" mask="url(#plateGap)">
    <use href="#leafA" fill="url(#redCuts)"/>
    <use href="#leafB" fill="url(#redCuts)"/>
    <g clip-path="url(#leafAClip)" fill="none" stroke="#d42c22" stroke-linecap="round">
      <use href="#veinsA" stroke-width="5.5"/>
      <circle cx="80" cy="78" r="10" stroke-width="4"/>
    </g>
    <g clip-path="url(#leafBClip)" fill="none" stroke="#d42c22" stroke-linecap="round">
      <use href="#veinsB" stroke-width="5.5"/>
      <circle cx="236" cy="324" r="10" stroke-width="4"/>
    </g>
    <g clip-path="url(#fishClip)">
      <rect width="300" height="400" fill="url(#scaleRed)"/>
    </g>
    <g clip-path="url(#tailClip)">
      <rect width="300" height="400" fill="#d42c22"/>
    </g>
    <use href="#finA" fill="#d42c22"/>
    <use href="#finB" fill="#d42c22"/>
    <use href="#finC" fill="#d42c22"/>
    <path d="M118 176 C106 188 100 204 100 220 M226 262 C238 250 246 236 248 220 M104 276 C96 264 92 250 93 236" fill="none" stroke="#d42c22" stroke-width="2.2" stroke-linecap="round"/>
  </g>

  <g id="ink" fill="none" stroke="#1b1613" stroke-linejoin="round" stroke-linecap="round">
    <use href="#leafA" stroke-width="2.6"/>
    <use href="#leafB" stroke-width="2.6"/>
    <use href="#leafA" transform="translate(9.6 9.36) scale(.88)" stroke-width="1" stroke-dasharray="19 5 6 4"/>
    <use href="#leafB" transform="translate(28.32 38.88) scale(.88)" stroke-width="1" stroke-dasharray="19 5 6 4"/>
    <use href="#veinsA" stroke-width="1.35"/>
    <use href="#veinsB" stroke-width="1.35"/>
    <circle cx="80" cy="78" r="3.2" fill="#1b1613"/>
    <circle cx="236" cy="324" r="3.2" fill="#1b1613"/>

    <g clip-path="url(#fishClip)" mask="url(#scaleMask)">
      <rect width="300" height="400" fill="url(#scaleInk)"/>
    </g>
    <use href="#fish" stroke-width="2.7"/>
    <use href="#tail" stroke-width="2.5"/>
    <g clip-path="url(#tailClip)" stroke-width="1.25">
      <path d="M84 289 C68 296 48 304 32 313 M84 289 C70 302 54 316 40 326 M84 289 C76 306 68 320 58 334 M84 289 C80 304 76 318 70 331"/>
    </g>
    <use href="#eye" fill="#1b1613" stroke-width="1.2"/>
    <use href="#gill" stroke-width="2"/>

    <use href="#finA" stroke-width="2"/>
    <use href="#finB" stroke-width="2"/>
    <use href="#finC" stroke-width="2"/>
    <path d="M181 187 C196 186 211 190 224 197 M183 192 C196 195 205 202 211 212 M186 198 C194 203 199 210 202 219 M210 217 C226 219 239 226 247 238 M213 224 C226 228 234 235 238 242 M216 232 C224 237 228 242 230 248 M153 256 C160 268 164 280 166 292 M150 262 C154 272 156 282 156 290 M147 268 C148 276 148 283 146 289" stroke-width="1.15"/>

    <path d="M150 151 C138 140 123 138 111 145 C103 150 101 159 105 166 M150 158 C136 159 124 168 119 181 C116 189 119 197 125 201 M154 148 C149 136 151 124 159 116" stroke-width="1.7"/>
    <path d="M118 176 C106 188 100 204 100 220 M226 262 C238 250 246 236 248 220 M104 276 C96 264 92 250 93 236" stroke-width="1.3" stroke-dasharray="15 5 3 5"/>
  </g>
</svg>
```
