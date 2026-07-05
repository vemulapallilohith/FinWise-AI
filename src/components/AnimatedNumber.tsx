import React, { useEffect, useState, useRef } from "react";
import { animate } from "motion/react";

interface AnimatedNumberProps {
  value: number;
  formatter?: (val: number) => string;
  duration?: number;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  formatter = (v) => Math.round(v).toLocaleString(),
  duration = 1.2,
}) => {
  const [displayValue, setDisplayValue] = useState(0);
  const prevValueRef = useRef(0);

  useEffect(() => {
    const from = prevValueRef.current;
    const to = value;
    
    const controls = animate(from, to, {
      duration,
      ease: [0.16, 1, 0.3, 1], // Custom fast-out, slow-in cubic bezier
      onUpdate: (latest) => {
        setDisplayValue(latest);
      },
    });

    prevValueRef.current = to;
    return () => controls.stop();
  }, [value, duration]);

  return <span>{formatter(displayValue)}</span>;
};
