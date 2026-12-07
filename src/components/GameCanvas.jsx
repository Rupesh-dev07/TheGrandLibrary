import { useEffect, useRef } from "react";
import { bootGame } from "../game.js";

export default function GameCanvas() {
  const hostRef = useRef(null);

  useEffect(() => {
    let unmounted = false;
    let teardown = null;
    bootGame(hostRef.current).then((destroy) => {
      if (unmounted) destroy();
      else teardown = destroy;
    });
    return () => {
      unmounted = true;
      teardown?.();
    };
  }, []);

  return <div ref={hostRef} style={{ position: "fixed", inset: 0 }} />;
}
