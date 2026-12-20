import { atom } from "jotai/vanilla";
import { uncontrolled } from "jotai-uncontrolled";
import { store } from "../../atoms/store";

const totalProgressValueAtom = atom(0);
const totalProgressMaxAtom = atom(0);

export const getTotalProgressMax = () => store.get(totalProgressMaxAtom);
export const setTotalProgressValue = (value: number) => store.set(totalProgressValueAtom, value);
export const setTotalProgressMax = (max: number) => store.set(totalProgressMaxAtom, max);
export const resetTotalTimeProgress = () => {
  store.set(totalProgressValueAtom, 0);
  store.set(totalProgressMaxAtom, 0);
};

interface TotalTimeProgressProps {
  id: string;
}
export const TotalTimeProgress = (props: TotalTimeProgressProps) => {
  return (
    <uncontrolled.progress
      id={props.id}
      value={totalProgressValueAtom}
      max={totalProgressMaxAtom}
      atomStore={store}
      className="h-1.5 w-full overflow-hidden rounded-full bg-muted/50 outline-none [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-muted/50 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-primary"
    />
  );
};
