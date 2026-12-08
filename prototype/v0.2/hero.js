// 主人公（ちびの騎士、正面）。足もとが 0,0、高さ やく 246。太い輪郭線とセル塗り（光は左上から）
const OL = '#2a1810'
const S = `stroke="${OL}" stroke-linejoin="round" stroke-linecap="round"`

export const HERO_DEFS = `
<linearGradient id="hz-iris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14285e"/><stop offset=".45" stop-color="#2a62c8"/><stop offset="1" stop-color="#7ac8ff"/></linearGradient>
<linearGradient id="hz-blade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c8d4e2"/></linearGradient>`

/** 目（cx を中心に。ハイライトはどちらの目も左上） */
const eye = (cx, flip) => `
<path d="M${cx - 12} -147 C${cx - 12} -158 ${cx + 12} -158 ${cx + 12} -147 C${cx + 12} -134 ${cx - 12} -134 ${cx - 12} -147Z" fill="#fff"/>
<ellipse cx="${cx + flip * 0.6}" cy="-144" rx="8.6" ry="10.6" fill="url(#hz-iris)" stroke="#16204a" stroke-width="1.2"/>
<ellipse cx="${cx + flip * 0.6}" cy="-145.5" rx="4.2" ry="5.6" fill="#0c1230"/>
<path d="M${cx - 6} -137 Q${cx} -134.6 ${cx + 6} -137" stroke="#bfe8ff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".9"/>
<circle cx="${cx - 3.4}" cy="-149.4" r="3.6" fill="#fff"/><circle cx="${cx + 3.6}" cy="-139.4" r="1.7" fill="#fff"/>
<path d="M${cx - 14 * flip} -149 C${cx - 10 * flip} -159.6 ${cx + 9 * flip} -160.4 ${cx + 14 * flip} -150.6 L${cx + 15.4 * flip} -153 C${cx + 9 * flip} -163 ${cx - 11 * flip} -162.6 ${cx - 15.6 * flip} -150.4Z" fill="${OL}"/>
<path d="M${cx + 13 * flip} -151 l${4 * flip} -2.4" stroke="${OL}" stroke-width="2" stroke-linecap="round"/>
<path d="M${cx - 9} -134.6 Q${cx} -131.8 ${cx + 9} -134.6" stroke="#a86a4a" stroke-width="1.1" fill="none" stroke-linecap="round"/>`

export const HERO_BODY = `
<ellipse cx="2" cy="-2" rx="60" ry="11" fill="#000" opacity=".28"/>
<!-- はちまきの尾 -->
<!-- マント -->
<g class="cape"><path d="M-34 -106 C-58 -86 -68 -52 -66 -20 C-52 -12 -32 -16 -22 -20 L22 -20 C32 -16 52 -12 66 -20 C68 -52 58 -86 34 -106Z" fill="#d42a32" ${S} stroke-width="3"/>
<path d="M-28 -98 C-46 -78 -54 -50 -54 -22 L-42 -20 C-44 -48 -38 -76 -22 -98Z M28 -98 C46 -78 54 -50 54 -22 L64 -21 C66 -50 58 -80 34 -104Z" fill="#8a1420"/>
<path d="M-40 -88 C-52 -70 -58 -46 -58 -28" stroke="#ff6a6a" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/></g>
<!-- 足 -->
<g class="legL"><rect x="-22" y="-42" width="17" height="18" rx="4" fill="#2a2e5a" ${S} stroke-width="2.6"/>
<path d="M-24 -30 L-23 -12 Q-28 -8 -28 -2 L-3 -2 Q-3 -9 -6 -12 L-5 -30Z" fill="#8a5430" ${S} stroke-width="2.6"/>
<path d="M-22 -26 L-21 -13 M-11 -27 L-10 -13" stroke="#5a3218" stroke-width="2" fill="none"/>
<path d="M-24.4 -30 H-4.6 V-24 H-24.4Z" fill="#b87a48" ${S} stroke-width="2.2"/>
<ellipse cx="-14" cy="-33" rx="9.6" ry="7.4" fill="#d4dce6" ${S} stroke-width="2.4"/><path d="M-19 -36 Q-15 -39 -10 -37" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M-28 -2 Q-28 -9 -19 -10 L-13 -10 L-13 -2Z" fill="#d4dce6" ${S} stroke-width="2.2"/><path d="M-29 -2 H-2" stroke="${OL}" stroke-width="3.4" stroke-linecap="round"/></g>
<g class="legR"><rect x="5" y="-42" width="17" height="18" rx="4" fill="#1e2246" ${S} stroke-width="2.6"/>
<path d="M24 -30 L23 -12 Q28 -8 28 -2 L3 -2 Q3 -9 6 -12 L5 -30Z" fill="#7a4626" ${S} stroke-width="2.6"/>
<path d="M22 -26 L21 -13 M11 -27 L10 -13" stroke="#5a3218" stroke-width="2" fill="none"/>
<path d="M24.4 -30 H4.6 V-24 H24.4Z" fill="#a86c3c" ${S} stroke-width="2.2"/>
<ellipse cx="14" cy="-33" rx="9.6" ry="7.4" fill="#b8c4d2" ${S} stroke-width="2.4"/><path d="M10 -36 Q13 -38 17 -37" stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round"/>
<path d="M28 -2 Q28 -9 19 -10 L13 -10 L13 -2Z" fill="#b8c4d2" ${S} stroke-width="2.2"/><path d="M29 -2 H2" stroke="${OL}" stroke-width="3.4" stroke-linecap="round"/></g>
<!-- すそ -->
<path d="M-30 -62 L-35 -36 Q-18 -31 0 -33 Q18 -31 35 -36 L30 -62Z" fill="#2f6ad0" ${S} stroke-width="3"/>
<path d="M10 -62 L14 -33 Q26 -32 35 -36 L30 -62Z" fill="#1d4290"/>
<path d="M-32.6 -38 Q-18 -33.6 0 -35.4 Q18 -33.6 32.6 -38" stroke="#f2c23a" stroke-width="3" fill="none"/>
<path d="M-9 -58 L-10 -35 M9 -58 L10 -35" stroke="#f2c23a" stroke-width="2.4"/>
<!-- 体 -->
<rect x="-7" y="-122" width="14" height="12" fill="#f4b894" ${S} stroke-width="2"/>
<path d="M-30 -110 Q-34 -84 -30 -60 L30 -60 Q34 -84 30 -110 Q0 -118 -30 -110Z" fill="#2f6ad0" ${S} stroke-width="3"/>
<!-- 剣の腕 -->
<path d="M-34 -100 Q-46 -90 -50 -76" stroke="${OL}" stroke-width="19" fill="none" stroke-linecap="round"/>
<path d="M-34 -100 Q-46 -90 -50 -76" stroke="#2f6ad0" stroke-width="13" fill="none" stroke-linecap="round"/>
<path d="M-38 -96 Q-46 -88 -48 -80" stroke="#5a94f0" stroke-width="3" fill="none" stroke-linecap="round"/>
<!-- 剣 -->
<path d="M-53.8 -79.9 L-82 -171.7 L-92.3 -183.2 L-94.4 -167.9 L-66.2 -76.1Z" fill="url(#hz-blade)" ${S} stroke-width="3"/>
<path d="M-60 -78 L-92.3 -183.2 L-82 -171.7 L-53.8 -79.9Z" fill="#9aa8ba"/>
<path d="M-60 -78 L-92.3 -183.2" stroke="#ffffff" stroke-width="1.4"/>
<path d="M-53.8 -79.9 L-82 -171.7 L-92.3 -183.2 L-94.4 -167.9 L-66.2 -76.1Z" fill="none" ${S} stroke-width="3"/>
<path d="M-46.6 -82.1 L-73.4 -73.9" stroke="${OL}" stroke-width="10" stroke-linecap="round"/>
<path d="M-46.6 -82.1 L-73.4 -73.9" stroke="#f2c23a" stroke-width="5.6" stroke-linecap="round"/>
<path d="M-50 -82.4 L-70 -76.4" stroke="#fff0a0" stroke-width="1.6" stroke-linecap="round"/>
<circle cx="-60" cy="-78" r="4" fill="#e0283a" ${S} stroke-width="1.6"/>
<path d="M-60 -78 L-55.4 -62" stroke="${OL}" stroke-width="9" stroke-linecap="round"/>
<path d="M-60 -78 L-55.4 -62" stroke="#6a3e1e" stroke-width="5" stroke-linecap="round"/>
<circle cx="-54.4" cy="-58.6" r="5" fill="#f2c23a" ${S} stroke-width="2.2"/>
<!-- こぶし -->
<path d="M-66 -74 Q-68 -64 -60 -62 L-50 -63 Q-46 -66 -48 -74 Q-56 -78 -66 -74Z" fill="#8a5430" ${S} stroke-width="2.6"/>
<path d="M-62 -72 L-60 -64 M-56 -73 L-54.6 -64" stroke="#5a3218" stroke-width="1.6"/>
<path d="M-66 -78 Q-58 -82 -48 -78 L-47 -74 Q-57 -78 -66 -74Z" fill="#b87a48" ${S} stroke-width="2"/>
<!-- 胸あて -->
<path d="M-14 -118 L-11 -108 L0 -104 L11 -108 L14 -118 Q0 -113 -14 -118Z" fill="#2f6ad0" ${S} stroke-width="2.4"/>
<path d="M-12 -116 L-10 -109 L0 -105.4 L10 -109 L12 -116" stroke="#f2c23a" stroke-width="1.8" fill="none"/>
<path d="M-26 -108 Q-30 -86 -24 -70 Q-12 -62 0 -60 Q12 -62 24 -70 Q30 -86 26 -108 Q12 -104 0 -103 Q-12 -104 -26 -108Z" fill="#d4dce6" ${S} stroke-width="3"/>
<path d="M8 -103 Q16 -104 26 -108 Q30 -86 24 -70 Q16 -64 8 -62 Q14 -84 8 -103Z" fill="#98a6b8"/>
<path d="M-21 -102 Q-24 -88 -20 -76" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
<path d="M-22 -105 Q-12 -101 0 -100 Q12 -101 22 -105 M-21 -72 Q-10 -65.6 0 -64 Q10 -65.6 21 -72" stroke="#f2c23a" stroke-width="2.6" fill="none"/>
<path d="M0 -97 L3 -88.6 L11 -86 L3 -83.4 L0 -75 L-3 -83.4 L-11 -86 L-3 -88.6Z" fill="#f2c23a" ${S} stroke-width="1.8"/>
<path d="M0 -94 L1.4 -88 L0 -86Z" fill="#fff0a0"/>
<circle cx="-18" cy="-97" r="2.2" fill="#f2c23a" ${S} stroke-width="1"/><circle cx="18" cy="-97" r="2.2" fill="#f2c23a" ${S} stroke-width="1"/>
<!-- ベルト -->
<path d="M-31 -66 Q0 -60 31 -66 L31 -57 Q0 -51 -31 -57Z" fill="#7a4626" ${S} stroke-width="2.6"/>
<path d="M-30 -63 Q0 -57.4 30 -63" stroke="#a86c3c" stroke-width="1.6" fill="none"/>
<rect x="-7.4" y="-66" width="14.8" height="11.6" rx="2" fill="#f2c23a" ${S} stroke-width="2.2"/>
<rect x="-3.6" y="-62.6" width="7.2" height="4.8" rx="1" fill="#b07a14"/>
<path d="M-30 -60 h11 v12 q0 3 -3 3 h-5 q-3 0 -3 -3Z" fill="#8a5430" ${S} stroke-width="2.2"/>
<path d="M-30 -60 h11 v5 q-5.5 3 -11 0Z" fill="#a86c3c" ${S} stroke-width="1.8"/><circle cx="-24.5" cy="-55.6" r="1.4" fill="#f2c23a"/>
<!-- 肩あて -->
<path d="M-54 -94 Q-50 -86 -38 -86 Q-26 -86 -22 -94 Q-38 -98 -54 -94Z" fill="#b8c4d2" ${S} stroke-width="2.4"/>
<path d="M-54 -96 Q-55 -116 -38 -117 Q-21 -116 -22 -98 Q-38 -92 -54 -96Z" fill="#d4dce6" ${S} stroke-width="3"/>
<path d="M-52 -97 Q-38 -93 -24 -99" stroke="#f2c23a" stroke-width="2.6" fill="none"/>
<path d="M-48 -104 Q-46 -112 -38 -113" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>
<circle cx="-38" cy="-104" r="2.6" fill="#f2c23a" ${S} stroke-width="1.2"/>
<path d="M54 -94 Q50 -86 38 -86 Q26 -86 22 -94 Q38 -98 54 -94Z" fill="#98a6b8" ${S} stroke-width="2.4"/>
<path d="M54 -96 Q55 -116 38 -117 Q21 -116 22 -98 Q38 -92 54 -96Z" fill="#d4dce6" ${S} stroke-width="3"/>
<path d="M54 -96 Q55 -112 44 -116 Q48 -106 44 -96Z" fill="#98a6b8"/>
<path d="M52 -97 Q38 -93 24 -99" stroke="#f2c23a" stroke-width="2.6" fill="none"/>
<path d="M28 -106 Q31 -113 38 -114" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<circle cx="38" cy="-104" r="2.6" fill="#f2c23a" ${S} stroke-width="1.2"/>
<!-- 盾 -->
<g transform="rotate(8 52 -74)">
<path d="M28 -106 Q52 -114 76 -106 L76 -82 Q76 -54 52 -36 Q28 -54 28 -82Z" fill="#d4dce6" ${S} stroke-width="3"/>
<path d="M33.6 -101 Q52 -107.4 70.4 -101 L70.4 -82 Q70.4 -59 52 -43.4 Q33.6 -59 33.6 -82Z" fill="#2f6ad0" ${S} stroke-width="2.2"/>
<path d="M52 -105 Q62 -104 70.4 -101 L70.4 -82 Q70.4 -59 52 -43.4Z" fill="#1d4290"/>
<path d="M30.6 -100 Q30 -90 31 -82" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<path d="M37 -97 Q46 -100 52 -100.4" stroke="#5a94f0" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M52 -88 C47 -92 41 -97 33 -97 C35 -94 36 -92 38 -91 C35 -90 34 -88 35 -86 C38 -87 40 -87 42 -86 C40 -84 40 -82 42 -80 C45 -82 47 -82 49 -80 L50 -72 L46.6 -65 L52 -67.6 L57.4 -65 L54 -72 L55 -80 C57 -82 59 -82 62 -80 C64 -82 64 -84 62 -86 C64 -87 66 -87 69 -86 C70 -88 69 -90 66 -91 C68 -92 69 -94 71 -97 C63 -97 57 -92 52 -88Z" fill="#f2c23a" ${S} stroke-width="1.8"/>
<circle cx="52" cy="-90.4" r="4" fill="#f2c23a" ${S} stroke-width="1.6"/><path d="M55.6 -91.4 L59.4 -89.4 L55.6 -88.4Z" fill="#e0a020" ${S} stroke-width="1"/><circle cx="53.2" cy="-91.2" r=".9" fill="${OL}"/>
<path d="M40 -93 Q45 -91 49 -86 M64 -93 Q59 -91 55 -86" stroke="#fff0a0" stroke-width="1.3" fill="none" stroke-linecap="round"/>
<circle cx="33" cy="-102" r="1.8" fill="#f2c23a" ${S} stroke-width=".9"/><circle cx="71" cy="-102" r="1.8" fill="#f2c23a" ${S} stroke-width=".9"/><circle cx="52" cy="-40" r="1.8" fill="#f2c23a" ${S} stroke-width=".9"/>
</g>
<g class="tail tailR"><path d="M40 -178 C60 -184 80 -174 98 -182 C90 -168 78 -162 66 -160 C78 -152 88 -144 96 -136 C74 -140 56 -154 42 -166Z" fill="#2f6ad0" ${S} stroke-width="3"/>
<path d="M48 -172 C62 -174 76 -170 88 -174 M50 -164 C62 -156 74 -148 84 -142" stroke="#1d4290" stroke-width="2.4" fill="none"/></g>
<!-- 頭：はね毛 -->
<path d="M-40.1 -137.6 Q-49.5 -137.1 -55.5 -130.7 Q-51.3 -141.1 -48.8 -153.4Z" fill="#9a5426" ${S} stroke-width="3"/>
<path d="M-48.6 -152.9 Q-59.7 -153.2 -66.8 -147.5 Q-58.4 -158.2 -52.0 -170.8Z" fill="#9a5426" ${S} stroke-width="3"/>
<path d="M-51.9 -175.9 Q-60.4 -179.9 -65.1 -178.0 Q-55.4 -184.8 -47.7 -193.6Z" fill="#9a5426" ${S} stroke-width="3"/>
<path d="M-45.1 -198.9 Q-48.7 -205.3 -49.3 -205.7 Q-40.8 -208.3 -33.9 -213.0Z" fill="#9a5426" ${S} stroke-width="3"/>
<path d="M48.8 -153.5 Q53.9 -145.1 55.5 -130.8 Q47.0 -133.2 40.1 -137.6Z" fill="#9a5426" ${S} stroke-width="3"/>
<path d="M52.0 -170.9 Q61.3 -162.2 66.8 -147.6 Q56.7 -149.3 48.7 -153.0Z" fill="#9a5426" ${S} stroke-width="3"/>
<path d="M47.7 -193.5 Q58.3 -188.7 65.1 -177.9 Q57.5 -175.8 51.9 -175.8Z" fill="#9a5426" ${S} stroke-width="3"/>
<path d="M32.7 -214.0 Q41.6 -213.6 47.4 -207.2 Q45.1 -202.7 44.3 -200.2Z" fill="#9a5426" ${S} stroke-width="3"/>
<!-- 頭：うしろ髪 -->
<path d="M-50 -150 C-58 -172 -52 -200 -36 -214 C-26 -224 -8 -228 6 -226 C30 -224 52 -204 54 -176 C56 -160 52 -136 44 -120 L-44 -120 C-50 -132 -52 -142 -50 -150Z" fill="#9a5426" ${S} stroke-width="3.2"/>
<ellipse cx="-45" cy="-145" rx="6.4" ry="8.4" fill="#ffd8bc" ${S} stroke-width="2.4"/><path d="M-46 -149 Q-43 -146 -45 -141" stroke="#e8a080" stroke-width="1.6" fill="none"/>
<ellipse cx="45" cy="-145" rx="6.4" ry="8.4" fill="#f4c0a0" ${S} stroke-width="2.4"/>
<!-- 顔 -->
<path d="M-42 -170 C-44 -146 -38 -128 -24 -118 C-14 -111 14 -111 24 -118 C38 -128 44 -146 42 -170Z" fill="#ffe2c8" ${S} stroke-width="3"/>
<path d="M-41 -170 L41 -170 L41.4 -160 Q0 -150 -41.4 -160Z" fill="#f4b894"/>
<path d="M30 -150 C34 -136 30 -126 22 -120 C30 -128 34 -140 32 -152Z" fill="#f8c8a8"/>
<ellipse cx="-27" cy="-131" rx="8" ry="4.4" fill="#ff8a8a" opacity=".5"/><ellipse cx="27" cy="-131" rx="8" ry="4.4" fill="#ff8a8a" opacity=".5"/>
${eye(-17, 1)}
${eye(17, -1)}
<path d="M-.6 -134.6 Q1.4 -132.4 -.4 -130.8" stroke="#d08a66" stroke-width="1.6" fill="none" stroke-linecap="round"/>
<path d="M-9 -126 Q0 -118.6 9 -126 Q0 -122.6 -9 -126Z" fill="#b8402e" ${S} stroke-width="1.8"/>
<path d="M-4 -123.6 Q0 -121.4 4 -123.6" stroke="#ff9a8a" stroke-width="1.2" fill="none"/>
<!-- 前髪 -->
<path d="M-50 -160 C-52 -190 -32 -208 0 -208 C32 -208 52 -190 50 -160 C48 -150 46 -142 44 -134 C42 -146 40 -152 36 -158 C34 -154 33 -151 31 -149 C30 -156 26 -160 22 -166 C18 -162 14 -160 9 -159 C12 -164 10 -168 6 -172 C2 -166 -4 -162 -10 -160 C-8 -165 -9 -168 -12 -172 C-16 -166 -22 -162 -28 -160 C-25 -165 -25 -168 -27 -172 C-32 -162 -38 -156 -44 -150 C-42 -140 -44 -130 -46 -124 C-50 -136 -50 -148 -50 -160Z" fill="#a8602e" ${S} stroke-width="3"/>
<path d="M22 -166 C18 -162 14 -160 9 -159 C14 -163 16 -164 18 -172Z M44 -134 C42 -146 40 -152 36 -158 C40 -164 44 -170 48 -168 C49 -156 47 -144 44 -134Z" fill="#6e3a18"/>
<path d="M-34 -194 C-24 -202 -8 -205 8 -203" stroke="#e8a868" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M-40 -184 C-38 -190 -34 -194 -30 -196" stroke="#e8a868" stroke-width="2.4" fill="none" stroke-linecap="round"/>
<path d="M-56 -168 C-62 -170 -64 -164 -60 -160 C-58 -164 -56 -164 -52 -162Z M56 -170 C62 -174 66 -168 62 -162 C60 -166 58 -166 53 -164Z" fill="#9a5426" ${S} stroke-width="2.4"/>
<path d="M-31 -163.4 Q-20 -169.4 -7 -164 L-7.6 -160.4 Q-20 -165 -30.4 -159.8Z" fill="#5a2e12" ${S} stroke-width="1"/>
<path d="M31 -163.4 Q20 -169.4 7 -164 L7.6 -160.4 Q20 -165 30.4 -159.8Z" fill="#5a2e12" ${S} stroke-width="1"/>
<!-- はちまき -->
<path d="M-51 -177 Q0 -197 51 -177 L51 -165 Q0 -185 -51 -165Z" fill="#2f6ad0" ${S} stroke-width="3"/>
<path d="M-50 -169 Q0 -189 50 -169 L51 -165 Q0 -185 -51 -165Z" fill="#1d4290"/>
<path d="M-44 -176 Q-20 -186 0 -188" stroke="#7ab0ff" stroke-width="2" fill="none" stroke-linecap="round"/>
<path d="M-10 -197 L10 -197 L10 -184 Q10 -175 0 -169 Q-10 -175 -10 -184Z" fill="#f2c23a" ${S} stroke-width="2.6"/>
<path d="M-5.6 -192.4 L5.6 -192.4 L5.6 -184.4 Q5.6 -179 0 -175.4 Q-5.6 -179 -5.6 -184.4Z" fill="none" stroke="#b07a14" stroke-width="1.6"/>
<path d="M-6 -194 L-2 -194 L-6 -184Z" fill="#fff0a0"/>
<!-- アホ毛 -->
<path d="M0 -206 C0 -226 18 -244 34 -236 C24 -236 14 -228 10 -206Z" fill="#a8602e" ${S} stroke-width="3"/>
<path d="M6 -214 C8 -224 16 -232 24 -234" stroke="#e8a868" stroke-width="2" fill="none" stroke-linecap="round"/>
`
