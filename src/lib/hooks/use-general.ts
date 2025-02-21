import * as React from "react";

// Usage
/*
const App = () => {
  const [clicked, setClicked] = React.useState(false);
  useEffectOnce(() => {
    console.log('mounted');
  });
  return <button onClick={() => setClicked(true)}>Click me</button>;
};
*/

export const useEffectOnce = ({ callback }: { callback: () => void }): void => {
  const hasRunOnce = React.useRef<boolean>(false);

  React.useEffect(() => {
    if (!hasRunOnce.current) {
      callback();
      hasRunOnce.current = true;
    }
  }, [callback]);
};
