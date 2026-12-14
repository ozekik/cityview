import { render } from "@testing-library/react";
import { PerspectiveCamera, Vector3 } from "three";
import { expect, it, vi } from "vitest";
import Controls from "../src/components/Controls";

const camera = new PerspectiveCamera();
const pan = { target: new Vector3(), update: vi.fn() };
const zoom = { target: new Vector3() };
const frame = vi.fn();
const mapProps = vi.fn();
const zoomProps = vi.fn();

vi.mock("@react-three/fiber", () => ({
  useThree: (select: (scene: unknown) => unknown) => select({ camera }),
  useFrame: (callback: unknown) => frame(callback),
}));

vi.mock("@react-three/drei", async () => {
  const { useImperativeHandle } = await import("react");
  return {
    MapControls: ({ ref, ...props }: { ref: React.Ref<typeof pan> }) => {
      useImperativeHandle(ref, () => pan);
      mapProps(props);
      return null;
    },
    TrackballControls: ({ ref, ...props }: { ref: React.Ref<typeof zoom> }) => {
      useImperativeHandle(ref, () => zoom);
      zoomProps(props);
      return null;
    },
  };
});

it("keeps damped panning and trackball zoom centered on the same target", () => {
  const report = vi.fn();
  render(
    <Controls models={[]} system="geographic" onViewStateChange={report} />,
  );
  const map = mapProps.mock.lastCall![0];
  const wheel = zoomProps.mock.lastCall![0];
  expect(map).toMatchObject({
    enableDamping: true,
    enableZoom: false,
    maxDistance: 10000,
    maxPolarAngle: Math.PI / 2,
  });
  expect(wheel).toMatchObject({
    noPan: true,
    noRotate: true,
    noZoom: false,
    zoomSpeed: 0.5,
  });
  report.mockClear();
  const tick = frame.mock.lastCall![0];
  pan.target.set(10, 0, 20);
  expect(zoom.target).toBe(pan.target);
  wheel.onStart();
  wheel.onEnd();
  tick({}, 0.08);
  camera.position.set(10, 500, 520);
  wheel.onChange();
  tick({}, 0.08);
  expect(report).not.toHaveBeenCalled();
  tick({}, 0.08);
  expect(report).toHaveBeenCalledExactlyOnceWith({
    position: [10, 500, 520],
    target: [10, 0, 20],
  });
});
