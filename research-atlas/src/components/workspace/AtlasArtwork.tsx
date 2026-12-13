type Kind = 'compass' | 'manuscript' | 'academy' | 'search';

export function AtlasArtwork({ kind }: { kind: Kind }) {
  return <svg className="refined-art" viewBox="0 0 180 136" fill="none" aria-hidden="true" focusable="false">
    {kind === 'compass' ? <>
      <path d="M4 101c40 9 30-61 65-69s40 50 72 43 23-29 35-27" stroke="#c2b4ec" strokeWidth="2" strokeDasharray="4 7"/>
      <path d="M7 117c38 0 59 20 92 4s41-32 73-25M7 126c38 0 59 20 92 4s41-32 73-25" stroke="#927cb9" opacity=".38"/>
      <circle cx="99" cy="67" r="49" fill="#352859" stroke="#a998df" strokeWidth="1.2"/>
      <circle cx="99" cy="67" r="40" stroke="#8c77bb"/>
      <path d="M99 24v8m0 70v8m-43-43h8m70 0h8" stroke="#d4c7f3" strokeWidth="1.5"/>
      <path d="m122 42-12 37-35 14 12-36 35-15Z" fill="#dfd1ff"/>
      <path d="m122 42-12 37-11-12 23-25Z" fill="#ab93e5"/>
      <path d="m75 93 12-36 12 10-24 26Z" fill="#81c5ad"/>
      <circle cx="99" cy="67" r="4" fill="#352859"/>
      <path d="M151 31v14m-7-7h14M31 70v10m-5-5h10" stroke="#dfd1ff" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="27" cy="107" r="4" fill="#81c5ad"/>
    </> : kind === 'manuscript' ? <>
      <rect x="43" y="32" width="81" height="93" rx="9" transform="rotate(-13 43 32)" fill="#327f76"/>
      <rect x="61" y="18" width="81" height="99" rx="9" transform="rotate(8 61 18)" fill="#e0f1e9"/>
      <path d="m73 46 47 7m-49 6 37 6m-39 5 43 7m-45 4 32 5" stroke="#64897e" strokeWidth="2.6" strokeLinecap="round"/>
      <path d="m108 95 37-34 8 9-37 34-13 5 5-14Z" fill="#f4c886" stroke="#15333d" strokeWidth="2"/>
    </> : <>
      <path d="M13 91h39l15 16h58l20-28h25m-152-30h45l17-22h62" stroke="#6c9a92" strokeDasharray="4 6"/>
      <rect x="39" y="39" width="79" height="81" rx="9" transform="rotate(-9 39 39)" fill="#a9d8c5"/>
      <rect x="55" y="20" width="79" height="90" rx="9" transform="rotate(7 55 20)" fill="#edf7ef"/>
      <path d="m71 46 45 6m-45 6 36 5m-37 7 27 4" stroke="#3f796d" strokeWidth="2.5" strokeLinecap="round"/>
      {kind === 'search' ? <><circle cx="115" cy="83" r="22" fill="#d8c9f3" stroke="#3b3558" strokeWidth="3"/><path d="m132 99 17 17" stroke="#3b3558" strokeWidth="6" strokeLinecap="round"/></> : <><path d="m104 94 10 10 27-27" stroke="#206b5d" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"/><circle cx="148" cy="28" r="6" fill="#f0c887"/></>}
    </>}
  </svg>;
}
