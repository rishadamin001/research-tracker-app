// Decorative. The accompanying action and title carry the meaning.
export function WelcomeArt() {
  return <svg viewBox="0 0 426 354" className="gw-art" fill="none" aria-hidden="true" focusable="false">
    <g stroke="#9de6d5" opacity=".25">
      <circle cx="218" cy="177" r="146"/><circle cx="218" cy="177" r="161" strokeDasharray="1 7"/>
      <path d="M46 177h344M218 5v343"/>
    </g>
    <path d="M45 238C3 188 70 122 144 104S352 107 367 57C375 26 316 18 309 49S401 116 391 189Q385 231 335 248" stroke="#fcdb93" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 8"/>
    <circle cx="45" cy="238" r="8" fill="#f9c67d" stroke="#193540" strokeWidth="4"/>
    <g fill="#f9c67d">
      <path d="m90 70 3 13 12 3-12 3-3 13-3-13-12-3 12-3zM362 126l2 8 8 2-8 2-2 8-2-8-8-2 8-2z"/>
      <circle cx="60" cy="131" r="3"/><circle cx="271" cy="30" r="3"/>
    </g>
    <ellipse cx="212" cy="293" rx="147" ry="22" fill="#10242e" opacity=".68"/>
    <g transform="rotate(-9 193 238)">
      <path d="M94 239h201v48H94a24 24 0 0 1 0-48" fill="#b095d4"/>
      <path d="M132 245h163q-13 20 0 36H132a18 18 0 1 1 0-36" fill="#f6e8cc"/>
      <path d="M120 254h168m-172 9h144m-130 9h158" stroke="#d5c5b4" strokeWidth="2"/>
      <path d="M82 247v32m10-34v36" stroke="#483b74" strokeWidth="4"/>
      <path d="M117 207h211v34H117a17 17 0 0 1 0-34" fill="#dd9244"/>
      <path d="M150 212h178q-10 14 0 24H150a12 12 0 0 1 0-24" fill="#fff9e8"/>
      <path d="M228 222h23v36l-11-9-12 9z" fill="#d26e51"/>
    </g>
    <g transform="rotate(11 207 145)">
      <rect x="116" y="54" width="156" height="199" rx="15" fill="#112f3c"/>
      <rect x="116" y="46" width="156" height="199" rx="15" fill="#48aa99"/>
      <rect x="126" y="53" width="138" height="184" rx="9" fill="#e7d4b0"/>
      <rect x="126" y="49" width="138" height="184" rx="9" fill="#fff9e8"/>
      <path d="M145 49v184" stroke="#ecc09e"/>
      <path d="M116 69h17m-17 21h17m-17 21h17m-17 21h17m-17 21h17m-17 21h17m-17 21h17m-17 21h17" stroke="#152b39" strokeWidth="6" strokeLinecap="round"/>
      <path d="M160 75h56" stroke="#17675f" strokeWidth="7" strokeLinecap="round"/>
      <path d="M157 91h86m-86 13h65m-65 83h82m-82 13h60m-60 13h42" stroke="#93b9b1" strokeWidth="3" strokeLinecap="round"/>
      <path d="M156 173v-57m0 57h86" stroke="#b4d6cf" strokeWidth="2"/>
      <path d="m167 157 21-23 19 9 26-24" stroke="#17675f" strokeWidth="3"/>
      <circle cx="167" cy="157" r="5" fill="#17675f"/><circle cx="188" cy="134" r="5" fill="#17675f"/><circle cx="207" cy="143" r="5" fill="#17675f"/><circle cx="233" cy="119" r="6" fill="#da8a2d"/>
      <path d="M244 44v38l-9-7-9 7V44z" fill="#e58a58"/>
    </g>
    <g transform="translate(318 84) rotate(22)">
      <rect width="16" height="114" rx="6" fill="#ffe39d"/>
      <path d="M8 0h3q5 0 5 6v108H8" fill="#eda345"/>
      <path d="M0 114h16l-8 25z" fill="#f4d1a3"/>
      <path d="M4 127h8l-4 12z" fill="#132c3a"/>
      <rect width="16" height="13" rx="4" fill="#e88969"/><rect y="13" width="16" height="7" fill="#cce6e3"/>
    </g>
    <g transform="translate(307 241)">
      <circle cy="-70" r="14" stroke="#f1bf79" strokeWidth="6"/>
      <circle cy="7" r="64" fill="#9a6238"/><circle r="64" fill="#e4aa5c"/><circle r="60" fill="#ffe7b1"/>
      <circle r="53" fill="#16374b"/><circle r="47" stroke="#e4f6ed" strokeWidth="5" strokeDasharray="1 5.15"/>
      <path d="M0-42v10m0 64v10M-42 0h10m64 0h10" stroke="#f5d797" strokeWidth="3"/>
      <g className="gw-needle"><path d="m27-35-16 44-22-18z" fill="#f7c875"/><path d="m-27 35 16-44L11 9z" fill="#8bd5bd"/><path d="M27-35 0 0l-11-9zM-27 35 0 0l11 9z" fill="#fff" opacity=".42"/></g>
      <circle r="5" fill="#16374b"/>
    </g>
  </svg>;
}

export function ExperienceArt({ stage }: { stage: number }) {
  return <svg viewBox="0 0 94 64" width="94" height="64" fill="none" aria-hidden="true">
    <ellipse cx="46" cy="57" rx="40" ry="5" fill="currentColor" opacity=".12"/>
    <path d="M26 29v19q0 7 8 7h26q8 0 8-7V29" fill="#287e79"/>
    <path d="m10 24 36-12 37 12-37 12z" fill="#142e42"/>
    <path d="m45 24 29 5v12" stroke="#efb853" strokeWidth="2"/>
    <circle cx="74" cy="42" r="4" fill="#efb853"/>
    {stage===0 && <g transform="translate(14 29) rotate(-8)"><rect width="30" height="25" rx="3" fill="#f0c27d"/><path d="M15 3Q9 0 2 2v19q7-2 13 1 6-3 13-1V2Q21 0 15 3" fill="#fff6e1"/><path d="M15 3v19" stroke="#d3b781"/></g>}
    {stage===1 && <g transform="translate(12 20) rotate(-8)"><rect width="28" height="36" rx="4" fill="#d9d0f3"/><rect x="6" y="6" width="16" height="4" rx="2" fill="#7858aa"/><path d="M6 17h16M6 23h12" stroke="#7858aa" strokeWidth="2"/></g>}
    {stage===2 && <g stroke="#e69447" strokeWidth="5" strokeLinecap="round"><circle cx="26" cy="36" r="13" fill="#edf7fe"/><path d="M16 46 7 55"/></g>}
  </svg>;
}
