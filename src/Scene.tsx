import { pathPrediction } from "./forecast";
import { translate } from "./i18n";
import { Canvas, useFrame, ThreeEvent, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Line,
  Grid,
  GizmoHelper,
  GizmoViewport,
  ContactShadows,
} from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import * as T from "three";
import type { Item, Project, Vec } from "./data";
import { materials } from "./data";
import type { Simulation } from "./physics";

const glassVertex = `
 varying vec3 n; varying vec3 eye; varying vec3 local;
 void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;eye=-v.xyz;local=position;gl_Position=projectionMatrix*v;}`;
const glassFragment = `
 varying vec3 n; varying vec3 eye; varying vec3 local;
 float strip(float p,float w){return 1.-smoothstep(w*.7,w,abs(p));}
 void main(){
 vec3 N=normalize(n), V=normalize(eye), R=reflect(-V,N);
 float f=pow(1.-abs(dot(N,V)),2.);
 float a=atan(R.x,R.z), y=local.y+.5;
 float s=strip(a+1.24,.145)*(.24+.58*y)+strip(a+1.47,.025)*.72+strip(a-.92,.08)*.54+strip(a-1.31,.29)*.21+strip(a-2.05,.067)*.86+strip(a+2.48,.1)*.87;
 float base=1.-smoothstep(.025,.16,y);
 float rim=strip(y-.992,.009)+strip(y-.048,.012)*.86+strip(y-.018,.007);
 float caustic=pow(abs(sin(47.*a+11.*R.y)),8.)*base;
 float l=.05+f*.86+s+rim*(.65+.4*cos(a*4.))+base*.23+caustic*.45+pow(abs(N.y),5.)*.24;
 vec3 c=mix(vec3(.05,.23,.42),vec3(.68,.89,1.),l)+vec3(.18,.14,.1)*s;
 c+=vec3(0.,.22,.26)*base;
 gl_FragColor=vec4(c,min(.98,.115+l*.88));
 }`;
export function Imported({ data }: { data: number[] }) {
  const geo = useMemo(() => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(data, 3));
    g.computeVertexNormals();
    return g;
  }, [data]);
  useEffect(() => () => geo.dispose(), [geo]);
  return <primitive attach="geometry" object={geo} />;
}
export function Shape({ o }: { o: Item }) {
  const points = useMemo(
    () =>
      (o.shape === "bottle"
        ? [
            [0, -0.5],
            [0.48, -0.5],
            [0.5, 0.26],
            [0.2, 0.38],
            [0.2, 0.5],
            [0, 0.5],
          ]
        : [
            [0, -0.49],
            [0.36, -0.49],
            [0.401, -0.5],
            [0.427, -0.487],
            [0.431, -0.47],
            [0.5, 0.489],
            [0.499, 0.498],
            [0.49, 0.5],
            [0.479, 0.496],
            [0.475, 0.486],
            [0.401, -0.424],
            [0.389, -0.438],
            [0, -0.438],
          ]
      ).map(([x, y]) => new T.Vector2(x, y)),
    [o.shape],
  );
  const spring = useMemo(
    () =>
      new T.CatmullRomCurve3(
        Array.from(
          { length: 161 },
          (_, i) =>
            new T.Vector3(
              0.44 * Math.cos((i * Math.PI) / 10),
              i / 160 - 0.5,
              0.44 * Math.sin((i * Math.PI) / 10),
            ),
        ),
      ),
    [],
  );
  return (
    <group scale={o.size}>
      <mesh castShadow>
        {o.mesh ? (
          <Imported data={o.mesh} />
        ) : ["cup", "bottle"].includes(o.shape) ? (
          <latheGeometry args={[points, 128]} />
        ) : o.shape === "ball" ? (
          <sphereGeometry args={[0.5, 64, 40]} />
        ) : o.shape === "rock" ? (
          <dodecahedronGeometry args={[0.55, 0]} />
        ) : o.shape === "cylinder" ? (
          <cylinderGeometry args={[0.5, 0.5, 1, 64]} />
        ) : o.shape === "coil" ? (
          <tubeGeometry args={[spring, 250, 0.04, 10, false]} />
        ) : o.shape === "leaf" ? (
          <sphereGeometry args={[0.5]} />
        ) : (
          <boxGeometry />
        )}
        {o.material === "Glass" && !o.color ? (
          <shaderMaterial
            transparent
            depthWrite={false}
            side={T.DoubleSide}
            vertexShader={glassVertex}
            fragmentShader={glassFragment}
          />
        ) : (
          <meshStandardMaterial
            color={o.color ?? materials[o.material][3]}
            roughness={0.32}
            metalness={0.25}
          />
        )}
      </mesh>
      {o.kind === "Basketball" &&
        [0, 1, 2].map((n) => (
          <mesh key={n} rotation={[n === 0 ? 1.57 : 0, n === 1 ? 1.57 : 0, 0]}>
            <torusGeometry args={[0.5, 0.009, 6, 48]} />
            <meshBasicMaterial color="#271f1b" />
          </mesh>
        ))}
      {o.kind === "Smartphone" && (
        <mesh position={[0, 0, 0.51]} scale={[0.91, 0.9, 0.03]}>
          <boxGeometry />
          <meshStandardMaterial color="#081423" roughness={0.12} />
        </mesh>
      )}
      {o.kind === "Book" && (
        <mesh position={[0.01, 0, 0]} scale={[1, 0.82, 0.98]}>
          <boxGeometry />
          <meshStandardMaterial color="#ebe2c5" />
        </mesh>
      )}
      {o.kind === "Feather" && (
        <mesh scale={[0.04, 1.1, 0.6]}>
          <cylinderGeometry />
          <meshStandardMaterial color="#eeeeee" />
        </mesh>
      )}
      {o.shape === "car" && (
        <mesh position={[0, 0.51, 0]} scale={[0.57, 0.52, 0.85]}>
          <boxGeometry />
          <meshStandardMaterial color="#466687" />
        </mesh>
      )}
      {o.shape === "car" &&
        [-0.31, 0.31].flatMap((x) =>
          [-0.48, 0.48].map((z) => (
            <mesh
              key={x + "," + z}
              position={[x, -0.34, z]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[0.115, 0.09, 0.28]}
            >
              <cylinderGeometry />
              <meshStandardMaterial color="#16191d" />
            </mesh>
          )),
        )}
    </group>
  );
}
function Camera({
  view,
  reset,
  distance,
}: {
  view: string;
  reset: number;
  distance: number;
}) {
  const controls = useRef<any>(null),
    camera = useThree((s) => s.camera);
  useEffect(() => {
    const d = distance;
    camera.position.set(
      ...((view === "Front"
        ? [0, d * 0.38, d * 1.48]
        : view === "Top"
          ? [0, d * 1.65, 0.001]
          : [d * 0.51, d * 0.96, d * 1.39]) as Vec),
    );
    controls.current.target.set(0, d * 0.38, 0);
    controls.current.update();
  }, [view, reset, distance, camera]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      maxPolarAngle={Math.PI * 0.5}
      minDistance={0.2}
      maxDistance={400}
    />
  );
}
function Target() {
  return (
    <group rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
      <mesh>
        <planeGeometry args={[7, 7]} />
        <shaderMaterial
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          vertexShader="varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
          fragmentShader={`varying vec2 v;
 void main(){vec2 p=(v-.5)*7.;float r=length(p);
 float b=.21*exp(-r*r*.62)+.5*exp(-abs(r-1.52)*6.)+exp(-abs(r-1.52)*40.)+.5*exp(-abs(r-1.91)*48.)+.6*exp(-abs(r-.38)*36.);
 b+=step(.87,cos(atan(p.y,p.x)*64.))*step(1.98,r)*step(r,2.13)*.55;
 gl_FragColor=vec4(.02,.83,1.,b);}`}
        />
      </mesh>
    </group>
  );
}
type Props = {
  sim: Simulation;
  p: Project;
  selected: number;
  select: (i: number) => void;
  move: (pos: Vec) => void;
  view: string;
  reset: number;
  grid: boolean;
  labels: boolean;
  trail: boolean;
  vectors: boolean;
  scale: boolean;
  drag: boolean;
  shadows: boolean;
};
function Objects({
  sim,
  p,
  selected,
  select,
  move,
  labels,
  trail,
  vectors,
  scale,
  drag,
}: Props) {
  const frame = sim.frames[sim.index],
    reading = frame.values[selected],
    o = p.items[selected];
  const path = useMemo(() => {
    if (!o || !trail) return [];
    if (sim.index) {
      const points: Vec[] = [];
      const stride = Math.max(1, Math.floor(sim.index / 250));
      for (let j = 0; j <= sim.index; j += stride)
        points.push(sim.frames[j].values[selected].p);
      return points;
    }
    if (p.lab || p.law || p.mode === "Collision") return [];
    return pathPrediction(o, p);
  }, [sim, sim.index, selected, trail]);
  const start = useRef<any>(null);
  const controls = useThree((s) => s.controls) as any;
  function down(e: ThreeEvent<PointerEvent>, i: number) {
    e.stopPropagation();
    select(i);
    if (!drag || (p.lab && p.mode !== "Fracture")) return;
    controls.enabled = false;
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(
      e.camera.getWorldDirection(new T.Vector3()),
      e.point,
    );
    start.current = { plane, point: e.point, pos: frame.values[i].p };
    (e.target as any).setPointerCapture(e.pointerId);
  }
  function up(e: ThreeEvent<PointerEvent>) {
    if (!start.current) return;
    const { plane, point, pos } = start.current;
    start.current = null;
    controls.enabled = true;
    (e.target as any).releasePointerCapture(e.pointerId);
    const v = e.ray.intersectPlane(plane, new T.Vector3());
    if (v) {
      v.sub(point).add(new T.Vector3(...pos));
      move([v.x, Math.max(0, v.y), v.z]);
    }
  }
  return (
    <>
      {p.items.map((item, i) => {
        const r = frame.values[i],
          s =
            (p.lab && p.mode !== "Fracture"
              ? p.mode === "Pendulum"
                ? 3
                : p.mode === "Spring"
                  ? 2
                  : p.mode === "Thermal"
                    ? 4
                    : 1
              : scale
                ? Math.min(25, 3 / Math.max(...item.size))
                : 1) * r.expansion;
        if (item.hidden) return null;
        if (r.pieces && sim.fracture) {
          return (
            <group key={item.id}>
              {r.pieces.map((a, k) => (
                <mesh
                  key={k}
                  scale={scale ? Math.min(s, 4) : 1}
                  position={[a.p[0], a.p[1] + (scale ? 0.008 : 0), a.p[2]]}
                  quaternion={a.q}
                >
                  <Imported data={sim.fracture!.parts[k].mesh} />
                  <meshStandardMaterial
                    side={T.DoubleSide}
                    color={materials[item.material][3]}
                    roughness={0.22}
                    emissive="#18566c"
                    transparent
                    opacity={0.88}
                  />
                </mesh>
              ))}
            </group>
          );
        }
        if (item.hidden) return null;
        return (
          <group
            key={item.id}
            position={[r.p[0], r.height + (item.size[1] * s) / 2, r.p[2]]}
            quaternion={r.q}
            scale={s}
            onPointerDown={(e) => down(e, i)}
            onPointerUp={up}
          >
            <Shape o={item} />
          </group>
        );
      })}
      {reading && !o.hidden && (
        <>
          {!p.lab && p.mode !== "Collision" && <Target />}
          {p.lab && p.mode === "Incline" && (
            <mesh
              position={[
                0,
                0.25 + 2.5 * Math.sin((p.lab.angle * Math.PI) / 180),
                0,
              ]}
              rotation={[0, 0, (-p.lab.angle * Math.PI) / 180]}
            >
              <boxGeometry args={[5.4, 0.1, 1.5]} />
              <meshStandardMaterial color="#336692" />
            </mesh>
          )}
          {p.lab && p.mode === "Pendulum" && (
            <Line
              points={[
                [0, 0.4 + p.lab.length + 1.5 * o.size[1], 0],
                [reading.p[0], reading.height + 1.5 * o.size[1], 0],
              ]}
              color="#71dbff"
              lineWidth={2}
            />
          )}
          {p.mode === "Spring" && (
            <Line
              points={Array.from({ length: 180 }, (_, j): Vec => [
                0.12 * Math.sin(j * 0.42),
                4 - ((4 - reading.height - o.size[1]) * j) / 179,
                0.12 * Math.cos(j * 0.42),
              ])}
              color="#a883ff"
              lineWidth={3}
            />
          )}
          {p.mode === "Buoyancy" && (
            <mesh position={[0, 0.5, 0]}>
              <boxGeometry args={[3, 1, 2]} />
              <meshStandardMaterial
                color="#1aaaff"
                transparent
                opacity={0.32}
                depthWrite={false}
              />
            </mesh>
          )}
          {path.length > 1 && (
            <Line
              points={path}
              color="#00d4ff"
              dashed
              dashSize={0.15}
              gapSize={0.14}
              lineWidth={1.6}
            />
          )}
          {labels && !p.lab && reading.height > 0.45 && (
            <group position={[reading.p[0], 0, reading.p[2]]}>
              <Line
                points={[
                  [-2.7, 0, 0.94],
                  [-2.7, reading.height, 0.94],
                ]}
                color="#7390aa"
                dashed
                dashSize={0.1}
                gapSize={0.1}
              />
              {[0, reading.height].map((h) => (
                <Line
                  key={h}
                  points={[
                    [-2.92, h, 1.01],
                    [-2.48, h, 0.87],
                  ]}
                  color="#9fb5c8"
                />
              ))}
            </group>
          )}
          {vectors && reading.speed > 0.01 && (
            <arrowHelper
              args={[
                new T.Vector3(...reading.v).normalize(),
                new T.Vector3(...reading.p),
                Math.min(4, reading.speed / 3),
                0xb895ff,
              ]}
            />
          )}
        </>
      )}
    </>
  );
}
function Label({
  position,
  element,
}: {
  position: Vec;
  element: React.RefObject<HTMLSpanElement | null>;
}) {
  const vector = useMemo(() => new T.Vector3(), []);
  useFrame(({ camera, size }) => {
    const p = vector.set(...position).project(camera);
    if (element.current) {
      element.current.style.left = ((p.x + 1) * size.width) / 2 + "px";
      element.current.style.top = ((1 - p.y) * size.height) / 2 + "px";
      element.current.style.visibility = p.z > 1 ? "hidden" : "visible";
    }
  });
  return null;
}
export default function Scene(props: Props) {
  const label = useRef<HTMLSpanElement>(null);
  const r = props.sim.frames[props.sim.index].values[props.selected];
  const visible =
    props.labels &&
    !props.p.lab &&
    r &&
    r.height > 0.45 &&
    !props.p.items[props.selected].hidden &&
    props.view !== "Top";
  const collision = props.p.mode === "Collision";
  const d = r?.broken
    ? Math.max(
        1,
        Math.min(
          14,
          1 +
            Math.sqrt(
              (props.sim.fracture?.budget ?? 0) /
                props.p.items[props.selected].mass,
            ) *
              0.95,
        ),
      )
    : props.p.lab && props.p.mode !== "Fracture"
      ? {
          Thermal: 2,
          Buoyancy: 3,
          Incline: 7,
          Spring: 5,
          Pendulum: props.p.lab.length + 2,
          Fracture: 16,
        }[props.p.lab.type]
      : collision
        ? Math.max(
            1.6,
            ...props.p.items.map((o) =>
              Math.max(Math.abs(o.pos[0]) * 1.8, o.pos[1] + o.size[1] * 1.5),
            ),
          )
        : Math.max(
            16,
            ...props.p.items.map((o) =>
              Math.max(o.pos[1] + 5, Math.abs(o.pos[0]) * 1.7),
            ),
          );
  return (
    <>
      <Canvas
        frameloop="demand"
        dpr={[1, 1.75]}
        camera={{ fov: 36, near: 0.03, far: 800 }}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        fallback={<p>{translate("WebGL 2 is required for the viewport.")}</p>}
      >
        <Camera view={props.view} reset={props.reset} distance={d} />
        <hemisphereLight intensity={2.1} groundColor="#6f90aa" />
        <directionalLight position={[5, 10, 4]} intensity={3} />
        <pointLight position={[-4, 5, -3]} intensity={90} color="#51ceff" />
        {props.grid && (
          <Grid
            infiniteGrid
            cellSize={collision ? 0.1 : 1}
            sectionSize={collision ? 0.5 : 5}
            cellColor="#334860"
            sectionColor="#446182"
            cellThickness={0.7}
            sectionThickness={1}
            fadeDistance={collision ? 6.4 : 64}
            fadeStrength={1.6}
          />
        )}
        <Objects {...props} scale={props.scale && !collision} />
        {props.shadows && (
          <ContactShadows
            position={[0, 0.005, 0]}
            scale={collision ? 3 : 22}
            far={collision ? 1 : 12}
            opacity={0.7}
            blur={2}
            resolution={256}
          />
        )}
        <GizmoHelper alignment="bottom-right" margin={[58, 58]}>
          <GizmoViewport
            axisColors={["#fa697a", "#56db9e", "#519cff"]}
            axisHeadScale={0.77}
            labelColor="#081019"
            hideNegativeAxes
          />
        </GizmoHelper>
        {visible && (
          <Label
            element={label}
            position={[r.p[0] - 2.7, r.height / 2, r.p[2] + 0.94]}
          />
        )}
      </Canvas>
      {visible && (
        <span className="measure" ref={label}>
          {r.height.toFixed(2)} m
        </span>
      )}
    </>
  );
}
