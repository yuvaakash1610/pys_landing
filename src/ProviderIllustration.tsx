export default function ProviderIllustration({ kind }: { kind: number }) {
  return (
    <svg className="provider-illustration" viewBox="0 0 240 140" aria-hidden="true">
      <defs>
        <linearGradient id={`provider-bg-${kind}`} x2="1" y2="1">
          <stop stopColor="#dceaff" />
          <stop offset="1" stopColor="#b5ccff" />
        </linearGradient>
      </defs>
      <rect width="240" height="140" rx="16" fill={`url(#provider-bg-${kind})`} />
      <g stroke="#88a9ec" strokeWidth="1" opacity=".5">
        <path d="M0 112H240 M0 88H240 M0 64H240 M24 0V140 M60 0V140 M96 0V140 M132 0V140 M168 0V140 M204 0V140" />
      </g>
      {kind === 0 && <g className="provider-art-main">
        <rect x="40" y="20" width="154" height="100" rx="12" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        <path d="M40 43H194" stroke="#b9cbed" strokeWidth="2" />
        <circle cx="53" cy="32" r="3" fill="#2461cf" />
        {[0,1,2,3,4,5].map((n)=><rect key={n} x={54+(n%3)*43} y={54+Math.floor(n/3)*28} width="34" height="20" rx="5" fill={n===1?'#2461cf':'#e0ebff'} />)}
        <path d="m143 104 7 7 15-16" fill="none" stroke="#2461cf" strokeWidth="3" strokeLinecap="round" />
      </g>}
      {kind === 1 && <g className="provider-art-main">
        <rect x="38" y="24" width="159" height="94" rx="12" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        {[28,46,65].map((h,i)=><rect key={h} x={58+i*38} y={105-h} width="25" height={h} rx="5" fill={['#9cbaff','#5885e6','#1853c7'][i]} />)}
        <path d="m53 60 39-18 28 5 46-22 m-15 0 15 0 -4 14" fill="none" stroke="#1853c7" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </g>}
      {kind === 2 && <g className="provider-art-main">
        <rect x="36" y="22" width="165" height="98" rx="12" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        <path d="M51 98H187 M51 76H187 M51 54H187" stroke="#d4e1fa" />
        <path d="m53 94 27-19 23 8 31-35 22 12 30-26" fill="none" stroke="#1853c7" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        {[ [80,75],[103,83],[134,48],[156,60],[186,34] ].map(([x,y])=><circle key={x} cx={x} cy={y} r="4" fill="#fff" stroke="#1853c7" strokeWidth="2" />)}
      </g>}
      {kind === 3 && <g className="provider-art-main">
        <rect x="45" y="18" width="115" height="105" rx="11" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        {[43,60,77,94].map(y=><g key={y}><path d={`m57 ${y} 4 4 8-9`} fill="none" stroke="#2461cf" strokeWidth="2.5" strokeLinecap="round" /><path d={`M77 ${y}H139`} stroke="#b7ccef" strokeWidth="4" strokeLinecap="round" /></g>)}
        <circle cx="172" cy="88" r="24" fill="#2461cf" stroke="#fff" strokeWidth="3" />
        <path d="M172 72v17l10 6" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      </g>}
      {kind === 4 && <g className="provider-art-main">
        <rect x="34" y="25" width="168" height="92" rx="12" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        <path d="M49 46H150" stroke="#bed0f1" strokeWidth="7" strokeLinecap="round" />
        <rect x="49" y="72" width="42" height="31" rx="5" fill="#dce8ff" />
        <rect x="99" y="72" width="42" height="31" rx="5" fill="#dce8ff" />
        <path d="M169 48a20 20 0 0 0-20 20c0 15 20 34 20 34s20-19 20-34a20 20 0 0 0-20-20z" fill="#2461cf" />
        <circle cx="169" cy="68" r="7" fill="#fff" />
      </g>}
      {kind === 5 && <g className="provider-art-main">
        <rect x="48" y="22" width="143" height="100" rx="12" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        <path d="M48 46H191 M79 15v18 M158 15v18" stroke="#2860c8" strokeWidth="4" strokeLinecap="round" />
        {[0,1,2,3,4,5].map(n=><rect key={n} x={62+n%3*40} y={57+Math.floor(n/3)*28} width="31" height="21" rx="5" fill={n===4?'#2461cf':'#dce8ff'} />)}
        <path d="m108 95 5 5 10-12" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>}
      {kind === 6 && <g className="provider-art-main">
        <rect x="46" y="20" width="143" height="100" rx="12" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        <circle cx="73" cy="50" r="14" fill="#dce8ff" />
        <path d="m66 50 5 5 10-11" fill="none" stroke="#2461cf" strokeWidth="3" strokeLinecap="round" />
        <path d="M98 44h70 M98 55h46 M62 78h108 M62 92h76" stroke="#adc5f1" strokeWidth="5" strokeLinecap="round" />
        <circle cx="183" cy="100" r="20" fill="#2461cf" stroke="#fff" strokeWidth="3" />
        <path d="m174 100 6 6 12-14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      </g>}
      {kind === 7 && <g className="provider-art-main">
        <rect x="37" y="27" width="160" height="90" rx="13" fill="#fff" stroke="#2860c8" strokeWidth="2" />
        <path d="M48 48h139v18H48z" fill="#2461cf" />
        <path d="M54 82h53 M54 96h34" stroke="#b4c9ef" strokeWidth="5" strokeLinecap="round" />
        <path d="M154 80l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#5885e6" />
      </g>}
    </svg>
  )
}
