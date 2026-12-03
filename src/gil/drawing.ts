/** Gil, corbeau pie. Posé : corps, tête et tête sous l'aile. En vol : deux ailes qui battent. */
export const drawing = `<svg viewBox="0 0 200 160" aria-hidden="true">
  <g class="perch">
    <g stroke="#1b1a2e" stroke-width="4.5" stroke-linecap="round" fill="none">
      <path d="M96 116L93 146M93 146l17 1M93 146l-12 2M93 146l10 5"/>
      <path d="M111 114L112 146M112 146l17 0M112 146l-11 3M112 146l11 5"/>
    </g>
    <g class="body">
      <path class="ruff" d="M162 84L150 94L153 105L140 111L141 125L121 120L118 139L101 127L89 137L79 128L65 129L60 117L41 118L51 101L29 96L43 84L34 73L45 65L44 53L61 52L61 34L81 44L89 28L102 39L115 35L124 44L140 43L137 59L160 60L146 75Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
      <path class="tail" d="M58 96L9 128L12 136L22 136L25 142L36 139L76 114Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
      <path d="M22 136L60 110" stroke="#4a4770" stroke-width="2.5"/>
      <path d="M52 101C56 72 90 44 124 44C148 50 151 82 138 102C122 125 82 128 52 101Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4"/>
      <path d="M106 47C118 41 136 46 143 59C150 78 143 98 130 109C119 117 106 118 99 115C112 94 116 66 106 47Z" fill="#fbf4e2"/>
      <g stroke="#b9ab97" stroke-width="2.4" fill="none" stroke-linecap="round">
        <path d="M136 76l-6 7M132 90l-6 6M123 101l-6 5M139 64l-4 6"/>
      </g>
      <path class="wing" d="M33 116C44 82 78 56 106 58C121 64 119 88 104 99C84 112 58 113 33 116Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
      <g stroke="#4a4770" stroke-width="3" fill="none" stroke-linecap="round">
        <path d="M50 106C66 96 86 94 100 84"/>
        <path d="M60 96C74 86 90 82 104 73"/>
        <path d="M76 80C84 74 92 71 101 69"/>
      </g>
    </g>
    <g class="head">
      <path class="ruff" d="M173 46L163 52L161 63L150 65L143 76L132 66L120 76L116 61L103 61L103 49L96 41L103 32L97 20L113 19L114 4L127 9L136 2L145 8L157 8L158 20L173 23L163 36Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
      <path d="M108 55C106 34 118 14 139 14C158 14 166 28 163 42C160 56 146 62 138 64C126 66 114 64 108 55Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4"/>
      <path d="M116 30C121 21 129 18 138 18" stroke="#4a4770" stroke-width="3.5" fill="none" stroke-linecap="round"/>
      <g class="jaw">
        <path d="M158 43L190 47C181 54 168 56 157 52Z" fill="#57546f" stroke="#1b1a2e" stroke-width="3.5" stroke-linejoin="round"/>
      </g>
      <path d="M159 27C178 27 194 36 199 49C186 46 172 46 157 45Z" fill="#57546f" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
      <path d="M163 32C171 32 178 34 184 38" stroke="#8b88a6" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <circle cx="145" cy="33" r="9" fill="#fbf4e2" stroke="#1b1a2e" stroke-width="2.5"/>
      <circle class="pupil" cx="147" cy="33" r="5" fill="#1b1a2e"/>
      <path class="lid" d="M134 32A11 11 0 0 1 156 32Z" fill="#2d2a44"/>
    </g>
    <g class="tuck">
      <path d="M72 62C82 44 108 40 124 50C136 60 128 78 110 82C92 84 76 78 72 62Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4"/>
      <path d="M44 110C52 78 84 58 112 66C122 76 112 94 98 102C80 110 60 110 44 110Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4"/>
      <path d="M104 56q7 5 13 1" stroke="#fbf4e2" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M60 98C76 90 92 86 106 76" stroke="#4a4770" stroke-width="3" fill="none"/>
    </g>
  </g>
  <g class="fly">
    <path class="far" d="M104 80C96 52 78 26 50 8C56 34 62 60 84 84Z" fill="#4a4770" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
    <path d="M60 82L10 78L6 90L14 98L62 98Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
    <path d="M50 88C68 70 118 66 146 76C152 92 128 108 100 108C78 108 62 100 50 88Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4"/>
    <path d="M112 72C126 70 140 72 146 77C149 90 136 101 118 105C108 98 106 84 112 72Z" fill="#fbf4e2"/>
    <path d="M136 80C136 64 150 58 162 62C174 66 174 80 164 86C154 90 142 90 136 80Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4"/>
    <path d="M168 66C182 66 192 72 197 80C186 82 176 82 167 82Z" fill="#57546f" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="158" cy="71" r="6" fill="#fbf4e2"/>
    <circle cx="160" cy="71" r="3.4" fill="#1b1a2e"/>
    <path class="near" d="M122 82C118 48 98 16 62 -8L64 10L52 4L58 24L46 22L58 44L50 46C62 66 72 82 88 92Z" fill="#2d2a44" stroke="#1b1a2e" stroke-width="4" stroke-linejoin="round"/>
  </g>
</svg>`;
