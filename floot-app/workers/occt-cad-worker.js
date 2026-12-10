import { OcctKernel, JoinType } from "https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/+esm";
const WASM_URL = "https://cdn.jsdelivr.net/npm/occt-wasm@5.27.0/dist/occt-wasm.wasm";

self.addEventListener("message", async (event) => {
  const data = event.data;
  if (!data || !["build-sketch-solid", "mesh-brep", "import-step", "import-brep", "export-step", "export-brep", "inspect-brep", "boolean-op", "edge-modifier", "shell-solid", "pattern-solid", "loft-solid"].includes(data.type)) return;
  const started = performance.now();
  let kernel;
  const handles = [];
  const release = (shape) => { if (shape !== undefined) { try { kernel?.release(shape); } catch {} } };
  const countSubShapes = (shape, type) => { const items = kernel.getSubShapes(shape, type); const count = items.length; for (const item of items) release(item); return count; };
  try {
    kernel = await OcctKernel.init({ wasm: WASM_URL });
    let solid;
    if (data.type === "loft-solid") {
      const sections = Array.isArray(data.sections) ? data.sections : [];
      if (sections.length < 2) throw new Error("برای Loft حداقل دو اسکچ مقطع لازم است.");
      const wires = sections.map((section) => {
        const plane = section.plane || "XY";
        const offset = Number(section.offsetMm || 0);
        const to3 = (p) => plane === "XY" ? {x:p.x,y:p.y,z:offset} : plane === "XZ" ? {x:p.x,y:-offset,z:p.y} : {x:offset,y:p.x,z:p.y};
        const closed = (section.entities || []).filter(entity => entity.closed);
        const area = (entity) => {
          if (entity.kind === "circle") return Math.PI * Math.pow(Number(entity.radius || 0), 2);
          const points = [...(entity.points || [])];
          let value=0; for(let i=0;i<points.length;i++){const next=points[(i+1)%points.length];value+=points[i].x*next.y-next.x*points[i].y;}
          return Math.abs(value/2);
        };
        const outer = [...closed].sort((a,b)=>area(b)-area(a))[0];
        if (!outer) throw new Error("هر مقطع Loft باید یک پروفیل بسته داشته باشد.");
        const edges=[];
        if (outer.kind === "circle") {
          const center=to3(outer.points?.[0]||{x:0,y:0}),radius=Number(outer.radius||0);
          if(radius<=0)throw new Error("شعاع مقطع دایره‌ای باید مثبت باشد.");
          const normal=plane==="XY"?{x:0,y:0,z:1}:plane==="XZ"?{x:0,y:-1,z:0}:{x:1,y:0,z:0};
          edges.push(kernel.makeCircleEdge(center,normal,radius));
        } else {
          const points=[...(outer.points||[])];
          if(points.length>2&&Math.hypot(points[0].x-points[points.length-1].x,points[0].y-points[points.length-1].y)<1e-6)points.pop();
          if(points.length<3)throw new Error("پروفیل Loft حداقل سه رأس نیاز دارد.");
          for(let i=0;i<points.length;i++){const next=points[(i+1)%points.length];edges.push(kernel.makeLineEdge(to3(points[i]),to3(next)));}
        }
        handles.push(...edges);
        const wire=kernel.makeWire(edges);handles.push(wire);return wire;
      });
      solid = kernel.loft(wires, true, Boolean(data.ruled));
      handles.push(solid);
    } else if (data.type === "pattern-solid") {
      const source = kernel.fromBREP(data.brep);
      handles.push(source);
      const bodies = kernel.isSolid(source) ? [source] : kernel.getSubShapes(source, "solid");
      if (bodies.length !== 1) throw new Error("برای الگو، قطعه باید دقیقاً یک حجم مستقل داشته باشد.");
      if (bodies[0] !== source) handles.push(...bodies);
      const count = Math.floor(Number(data.count));
      if (!Number.isInteger(count) || count < 2 || count > 500) throw new Error("تعداد نمونه‌های الگو باید بین ۲ تا ۵۰۰ باشد.");
      if (data.operation === "circular") {
        const axis = data.axis === "x" ? {x:1,y:0,z:0} : data.axis === "y" ? {x:0,y:1,z:0} : {x:0,y:0,z:1};
        const angle = Math.max(1, Math.min(360, Number(data.angleDeg || 360))) * Math.PI / 180;
        solid = kernel.circularPattern(bodies[0], {x:0,y:0,z:0}, axis, angle, count);
      } else {
        const direction = data.axis === "x" ? {x:1,y:0,z:0} : data.axis === "y" ? {x:0,y:1,z:0} : {x:0,y:0,z:1};
        const spacing = Number(data.spacing);
        if (!Number.isFinite(spacing) || spacing <= 0) throw new Error("فاصله الگوی خطی باید بزرگ‌تر از صفر باشد.");
        solid = kernel.linearPattern(bodies[0], direction, spacing, count);
      }
      handles.push(solid);
    } else if (data.type === "shell-solid") {
      const source = kernel.fromBREP(data.brep);
      handles.push(source);
      const bodies = kernel.isSolid(source) ? [source] : kernel.getSubShapes(source, "solid");
      if (bodies.length !== 1) throw new Error("برای پوسته‌سازی، قطعه باید دقیقاً یک حجم مستقل داشته باشد.");
      if (bodies[0] !== source) handles.push(...bodies);
      const faces = kernel.getSubShapes(bodies[0], "face");
      handles.push(...faces);
      const index = Math.floor(Number(data.faceIndex));
      if (!Number.isInteger(index) || index < 0 || index >= faces.length) throw new Error("شماره سطح انتخاب‌شده خارج از محدوده است.");
      const thickness = Number(data.thickness);
      if (!Number.isFinite(thickness) || thickness <= 0) throw new Error("ضخامت پوسته باید بزرگ‌تر از صفر باشد.");
      solid = kernel.shell(bodies[0], [faces[index]], thickness, 1e-6, JoinType.Arc);
      handles.push(solid);
    } else if (data.type === "edge-modifier") {
      const source = kernel.fromBREP(data.brep);
      handles.push(source);
      const bodies = kernel.isSolid(source) ? [source] : kernel.getSubShapes(source, "solid");
      if (bodies.length !== 1) throw new Error("برای فیلتِر یا پخ، قطعه باید دقیقاً یک حجم مستقل داشته باشد.");
      if (bodies[0] !== source) handles.push(...bodies);
      const edges = kernel.getSubShapes(bodies[0], "edge");
      handles.push(...edges);
      if (!edges.length) throw new Error("یال قابل پردازشی در قطعه پیدا نشد.");
      const value = Number(data.value);
      if (!Number.isFinite(value) || value <= 0) throw new Error("مقدار فیلتِر یا پخ باید بزرگ‌تر از صفر باشد.");
      solid = data.operation === "chamfer" ? kernel.chamfer(bodies[0], edges, value) : kernel.fillet(bodies[0], edges, value);
      handles.push(solid);
    } else if (data.type === "boolean-op") {
      const first = kernel.fromBREP(data.firstBrep);
      const second = kernel.fromBREP(data.secondBrep);
      handles.push(first, second);
      const operation = data.operation === "fuse" ? "fuse" : data.operation === "common" ? "common" : "cut";
      solid = operation === "fuse" ? kernel.fuse(first, second) : operation === "common" ? kernel.common(first, second) : kernel.cut(first, second);
      handles.push(solid);
    } else if (data.type === "export-step" || data.type === "export-brep" || data.type === "inspect-brep") {
      solid = kernel.fromBREP(data.brep);
      handles.push(solid);
      const valid = kernel.isValid(solid);
      const topology = {
        solids: countSubShapes(solid, "solid"),
        shells: countSubShapes(solid, "shell"),
        faces: countSubShapes(solid, "face"),
        edges: countSubShapes(solid, "edge"),
        vertices: countSubShapes(solid, "vertex")
      };
      const volumeMm3 = kernel.getVolume(solid);
      if (data.type === "export-step") {
        if (!valid) throw new Error("B-rep ذخیره‌شده معتبر نیست و به STEP تبدیل نشد.");
        const step = kernel.exportStep(solid, { unit: "mm", schema: "AP242" });
        self.postMessage({ type: "occt-step-result", step, valid: true, volumeMm3, topology });
      } else if (data.type === "export-brep") {
        if (!valid) throw new Error("B-rep ذخیره‌شده معتبر نیست و صادر نشد.");
        self.postMessage({ type: "occt-brep-result", brep: kernel.toBREP(solid), valid, volumeMm3, topology });
      } else {
        self.postMessage({ type: "occt-inspect-result", valid, volumeMm3, topology });
      }
      return;
    }    } else if (data.type === "import-step") {
      solid = kernel.importStep(data.text);
      handles.push(solid);
    } else if (data.type === "import-brep" || data.type === "mesh-brep") {
      solid = kernel.fromBREP(data.text || data.brep);
      handles.push(solid);
    } else {
      const sketch = data.sketch;
      if (!sketch || !Array.isArray(sketch.entities) || !sketch.entities.length) throw new Error("اسکچ خالی است.");
      const closed = sketch.entities.filter(item => item.closed);
      if (!closed.length) throw new Error("برای ساخت حجم، حداقل یک پروفیل بسته لازم است.");
      const plane = sketch.plane || "XY";
      const offset = Number(sketch.offsetMm || 0);
      const to3 = (p) => plane === "XY" ? {x:p.x,y:p.y,z:offset} : plane === "XZ" ? {x:p.x,y:-offset,z:p.y} : {x:offset,y:p.x,z:p.y};
      const area = (entity) => {
        if (entity.kind === "circle") return Math.PI * Math.pow(Number(entity.radius || 0), 2);
        const points = [...(entity.points || [])];
        if (points.length > 2 && Math.hypot(points[0].x-points[points.length-1].x, points[0].y-points[points.length-1].y) < 1e-6) points.pop();
        let value = 0;
        for (let i=0;i<points.length;i++) { const next=points[(i+1)%points.length]; value += points[i].x*next.y-next.x*points[i].y; }
        return Math.abs(value/2);
      };
      const makeLoopWire = (entity) => {
        const edges = [];
        if (entity.kind === "circle") {
          const center = to3(entity.points?.[0] || {x:0,y:0});
          const radius = Number(entity.radius || 0);
          if (!Number.isFinite(radius) || radius <= 0) throw new Error("شعاع دایره باید بزرگ‌تر از صفر باشد.");
          const normal = plane === "XY" ? {x:0,y:0,z:1} : plane === "XZ" ? {x:0,y:-1,z:0} : {x:1,y:0,z:0};
          edges.push(kernel.makeCircleEdge(center, normal, radius));
        } else {
          const points = [...(entity.points || [])];
          if (points.length > 2 && Math.hypot(points[0].x-points[points.length-1].x, points[0].y-points[points.length-1].y) < 1e-6) points.pop();
          if (points.length < 3) throw new Error("پروفیل چندخطی حداقل به سه رأس نیاز دارد.");
          for (let i=0;i<points.length;i++) {
            const next = points[(i+1)%points.length];
            if (Math.hypot(points[i].x-next.x, points[i].y-next.y) < 1e-6) throw new Error("پروفیل دارای ضلع با طول صفر است.");
            edges.push(kernel.makeLineEdge(to3(points[i]),to3(next)));
          }
        }
        handles.push(...edges);
        const wire = kernel.makeWire(edges); handles.push(wire);
        return wire;
      };
      const sorted = [...closed].sort((a,b)=>area(b)-area(a));
      const outer = sorted[0];
      if (!Number.isFinite(area(outer)) || area(outer) <= 1e-6) throw new Error("مساحت پروفیل بیرونی معتبر نیست.");
      const outerWire = makeLoopWire(outer);
      let face = kernel.makeFace(outerWire); handles.push(face);
      if (sorted.length > 1) {
        const holeWires = sorted.slice(1).map(makeLoopWire);
        face = kernel.addHolesInFace(face, holeWires); handles.push(face);
      }
      const operation = data.operation === "revolve" ? "revolve" : "extrude";
      if (operation === "revolve") {
        const axis = plane === "XY"
          ? {point:{x:0,y:0,z:offset},direction:{x:0,y:1,z:0}}
          : plane === "XZ"
            ? {point:{x:0,y:-offset,z:0},direction:{x:0,y:0,z:1}}
            : {point:{x:offset,y:0,z:0},direction:{x:0,y:0,z:1}};
        const angleDeg = Math.min(360, Math.max(1, Number(data.revolveAngleDeg || 360)));
        solid = kernel.revolve(face, axis, angleDeg * Math.PI / 180);
      } else {
        const depth = Math.max(0.001, Number(data.depthMm || 100));
        const vector = plane === "XY" ? [0,0,depth] : plane === "XZ" ? [0,-depth,0] : [depth,0,0];
        solid = kernel.extrude(face, vector[0], vector[1], vector[2]);
      }
      handles.push(solid);
    }
    const valid = kernel.isValid(solid);
    if (!valid) throw new Error("OCCT هندسه تولیدشده را معتبر تشخیص نداد.");
    const volumeMm3 = kernel.getVolume(solid);
    const mesh = kernel.tessellate(solid, { linearDeflection: 0.1, angularDeflection: 0.35 });
    const brep = kernel.toBREP(solid);
    const payload = {
      type: data.type === "import-step" || data.type === "import-brep" ? "occt-import-result" : data.type === "boolean-op" ? "occt-boolean-result" : data.type === "edge-modifier" || data.type === "shell-solid" ? "occt-modifier-result" : data.type === "pattern-solid" ? "occt-pattern-result" : data.type === "loft-solid" ? "occt-loft-result" : "occt-solid-result",
      sourceFormat: data.type === "import-step" ? "STEP" : data.type === "import-brep" ? "BREP" : undefined,
      topology: { solids: countSubShapes(solid, "solid"), shells: countSubShapes(solid, "shell"), faces: countSubShapes(solid, "face"), edges: countSubShapes(solid, "edge"), vertices: countSubShapes(solid, "vertex") },
      operation: data.operation === "revolve" ? "revolve" : "extrude",
      valid,
      volumeMm3,
      brep,
      elapsedMs: Math.round(performance.now()-started),
      positions: mesh.positions,
      normals: mesh.normals,
      indices: mesh.indices
    };
    self.postMessage(payload, [mesh.positions.buffer, mesh.normals.buffer, mesh.indices.buffer]);
  } catch (error) {
    self.postMessage({type:"occt-solid-error",message:error instanceof Error?error.message:String(error),elapsedMs:Math.round(performance.now()-started)});
  } finally {
    for (const shape of handles.reverse()) release(shape);
    try { kernel?.releaseAll(); } catch {}
    try { kernel?.[Symbol.dispose](); } catch {}
  }
});
