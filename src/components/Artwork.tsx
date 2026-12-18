import Svg, { Circle, G, Path, Rect, Ellipse } from "react-native-svg";

// The skyline sits behind the date in the header.
export function Skyline() {
  return (
    <Svg width={158} height={104} viewBox="0 0 158 104">
      <Circle cx={105} cy={49} r={27} fill="#FFC57E" />
      <Path
        d="M46 35h32m-22-6h12m65 2h20"
        stroke="#82BC9F"
        strokeWidth={3}
        strokeLinecap="round"
      />
      <Path
        d="M18 104V84H34V60H45V50H64V72H76V55H108V80H121V44H146V62H160V104"
        fill="#2C6958"
      />
      <Path
        d="M44 63h12m-12 7h12m29-6h14m30-11h8m-8 7h8"
        stroke="#519079"
        strokeWidth={3}
      />
      <Path d="M0 104Q28 84 71 85Q108 86 158 73V104" fill="#1B594B" />
      <Path d="M57 104V72H103V104" fill="#FFE2B5" />
      <Path d="M55 70L61 57H99L105 70" fill="#FFF2D7" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Path
          key={i}
          d={`M${61 + 7.6 * i} 57h7.6L${65 + 10 * i} 70v2a5 5 0 0 1 -10 0v-2Z`}
          fill={i % 2 ? "#FFF2D7" : "#FF8951"}
        />
      ))}
      <Path d="M63 82h17v13H63zm22 0h12v22H85z" fill="#23584E" />
      <Path d="M67 90l5-5m-1 7 6-6" stroke="#73A596" strokeWidth={1.5} />
      <Path d="M118 104V81" stroke="#FCC48D" strokeWidth={3} />
      <Ellipse cx={118} cy={78} rx={10} ry={15} fill="#71B494" />
      <Circle cx={41} cy={101} r={11} fill="#519379" />
      <Circle cx={28} cy={104} r={9} fill="#71B494" />
      <Circle cx={134} cy={103} r={11} fill="#519379" />
      <Circle cx={151} cy={104} r={16} fill="#71B494" />
    </Svg>
  );
}

export function EmptyMap() {
  return (
    <Svg width={206} height={150} viewBox="0 0 206 150">
      <Ellipse cx={103} cy={119} rx={92} ry={12} fill="#E4EBE3" />
      <Path
        d="M34 54L79 42L129 56L173 44L192 113L133 128L72 112L14 126Z"
        fill="#D0E9D6"
      />
      <Path d="M79 42L129 56L133 128L72 112Z" fill="#B2D5BE" />
      <Path
        d="M27 78L75 66L131 102L184 87M51 117L60 71L55 49M111 122L104 87L155 69L163 120"
        stroke="#FFFEF6"
        strokeWidth={7}
        fill="none"
      />
      <Path
        d="M48 101Q64 77 87 99T139 88"
        stroke="#17634C"
        strokeWidth={3}
        strokeDasharray="4 6"
        fill="none"
        strokeLinecap="round"
      />
      <Circle
        cx={48}
        cy={101}
        r={6}
        fill="#17634C"
        stroke="white"
        strokeWidth={3}
      />
      <Ellipse cx={137} cy={86} rx={12} ry={4} fill="#689D81" />
      <G transform="translate(137,43)">
        <Path
          d="M0 41C-5 34 -29 12 -29 0a29 29 0 1 1 58 0C29 12 5 34 0 41"
          fill="#FF8049"
        />
        <Circle r={19} fill="#FFF8E8" />
        <Path
          d="M-12 0l3-9H9l3 9M-9 3v8H9V3M-1 3v7"
          stroke="#145746"
          strokeWidth={3}
          fill="#145746"
          strokeLinejoin="round"
        />
        <Path d="M-6 3h5v5h-5zm9 0h4v8H3z" fill="#FFF8E8" />
      </G>
      <Path
        d="M60 26h19m-9-9v18m113 2h10m-5-5v10M20 45h10m-5-5v10"
        stroke="#6EB596"
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
}
