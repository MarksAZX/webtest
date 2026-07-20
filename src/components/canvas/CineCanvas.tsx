import React, { useRef, useState, useEffect } from 'react';
import { useCinePlanStore, SceneObject } from '@/store/cineplan-store';
import { Stage, Layer, Rect, Circle, Line, Arc, Text, Group } from 'react-konva';
import Konva from 'konva';

// Conversion scale: 50 pixels = 1.0 meter
const PIXELS_PER_METER = 50;

export default function CineCanvas() {
  const {
    objects,
    selectedIds,
    toolMode,
    snapEnabled,
    showCones,
    showFovs,
    showMovementLines,
    showCameraTracks,
    isPresentationMode,
    viewState,
    setSelectedIds,
    setViewState,
    updateObject,
    addObject,
    measurePoints,
    setMeasurePoints,
  } = useCinePlanStore();

  const stageRef = useRef<Konva.Stage | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });
  
  // Local state to track interactive measurements
  const [localMeasure, setLocalMeasure] = useState<{ start: { x: number; y: number }; end: { x: number; y: number } } | null>(null);
  const [isDrawingMeasure, setIsDrawingMeasure] = useState(false);
  const [exportedImg, setExportedImg] = useState<string | null>(null);

  // Resize observer to keep the canvas strictly responsive and responsive to container size
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({ width: width || 800, height: height || 600 });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleExport = () => {
      const stage = stageRef.current;
      if (stage) {
        // Deselect before exporting
        const currentSelected = useCinePlanStore.getState().selectedIds;
        useCinePlanStore.getState().setSelectedIds([]);
        
        // Wait a tick for deselection to render
        setTimeout(() => {
          try {
            const dataURL = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
            
            // Standard computer auto-download
            const link = document.createElement('a');
            link.download = `Cineplan_Export_${new Date().getTime()}.png`;
            link.href = dataURL;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            // Show modal for mobile and Android compatibility so they can save directly
            setExportedImg(dataURL);
          } catch (err) {
            console.error('Failed to export canvas', err);
          } finally {
            // Restore selection
            useCinePlanStore.getState().setSelectedIds(currentSelected);
          }
        }, 120);
      }
    };
    window.addEventListener('export-canvas', handleExport);
    return () => window.removeEventListener('export-canvas', handleExport);
  }, []);

  // Snapping function
  const getSnappedValue = (val: number, step = 25) => {
    return snapEnabled ? Math.round(val / step) * step : val;
  };

  // Convert kelvin temperature to approximation RGB color
  const kelvinToColor = (kelvin: number): string => {
    let temp = kelvin / 100;
    let red, green, blue;

    if (temp <= 66) {
      red = 255;
      green = temp;
      green = 99.4708025861 * Math.log(green) - 161.1195681661;
      if (temp <= 19) {
        blue = 0;
      } else {
        blue = temp - 10;
        blue = 138.5177312231 * Math.log(blue) - 305.0447927307;
      }
    } else {
      red = temp - 60;
      red = 329.698727446 * Math.pow(red, -0.1332047592);
      green = temp - 60;
      green = 288.1221695283 * Math.pow(green, -0.0755148492);
      blue = 255;
    }

    const clamp = (x: number) => Math.round(Math.max(0, Math.min(255, x)));
    return `rgb(${clamp(red)}, ${clamp(green)}, ${clamp(blue)})`;
  };

  // Drag and drop elements from the library
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!stageRef.current) return;

    try {
      const dataStr = e.dataTransfer.getData('application/json');
      if (!dataStr) return;
      const item = JSON.parse(dataStr);

      // Calculate drop position relative to stage zoom and pan
      const stage = stageRef.current;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const scale = viewState.zoom;
      const dropX = (pointer.x - viewState.x) / scale;
      const dropY = (pointer.y - viewState.y) / scale;

      addObject({
        type: item.type,
        subType: item.subType,
        x: getSnappedValue(dropX),
        y: getSnappedValue(dropY),
        rotation: 0,
        width: item.width,
        height: item.height,
        name: item.name,
        color: item.defaultColor || '#3b82f6',
        locked: false,
        hidden: false,
        fov: item.fov,
        focalLength: item.focalLength,
        camHeight: item.camHeight,
        role: item.role,
        intensity: item.intensity,
        temperature: item.temperature,
        beamAngle: item.beamAngle,
        diffusion: item.diffusion,
        pose: item.pose,
      });
    } catch (err) {
      console.error('Failed to parse dropped element', err);
    }
  };

  // Mouse wheel zoom
  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;

    const scaleBy = 1.1;
    const oldScale = viewState.zoom;
    const pointer = stage.getPointerPosition();
    if (!pointer) return;

    const mousePointTo = {
      x: (pointer.x - viewState.x) / oldScale,
      y: (pointer.y - viewState.y) / oldScale,
    };

    let newScale = e.evt.deltaY < 0 ? oldScale * scaleBy : oldScale / scaleBy;
    newScale = Math.max(0.1, Math.min(10, newScale));

    setViewState({
      zoom: newScale,
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    });
  };

  // Pan Canvas manually or Tape Measure starting point
  const handleMouseDown = (e: Konva.KonvaEventObject<MouseEvent>) => {
    const isStageClicked = e.target === stageRef.current || e.target.name() === 'background-grid';
    
    if (toolMode === 'pan' || (toolMode === 'select' && e.evt.button === 1) || (toolMode === 'select' && isStageClicked)) {
      setIsPanning(true);
      setPanStart({ x: e.evt.clientX - viewState.x, y: e.evt.clientY - viewState.y });
      return;
    }

    if (toolMode === 'measure') {
      const stage = stageRef.current;
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const scale = viewState.zoom;
      const canvasX = (pointer.x - viewState.x) / scale;
      const canvasY = (pointer.y - viewState.y) / scale;

      setIsDrawingMeasure(true);
      setLocalMeasure({
        start: { x: canvasX, y: canvasY },
        end: { x: canvasX, y: canvasY },
      });
      return;
    }

    // Clear selection if clicked blank area on stage
    if (isStageClicked && toolMode === 'select') {
      setSelectedIds([]);
    }
  };

  const handleMouseMove = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (isPanning) {
      setViewState({
        x: e.evt.clientX - panStart.x,
        y: e.evt.clientY - panStart.y,
      });
      return;
    }

    if (toolMode === 'measure' && isDrawingMeasure && localMeasure) {
      const stage = stageRef.current;
      if (!stage) return;
      const pointer = stage.getPointerPosition();
      if (!pointer) return;

      const scale = viewState.zoom;
      const canvasX = (pointer.x - viewState.x) / scale;
      const canvasY = (pointer.y - viewState.y) / scale;

      setLocalMeasure({
        ...localMeasure,
        end: { x: canvasX, y: canvasY },
      });
    }
  };

  const handleMouseUp = () => {
    setIsPanning(false);

    if (toolMode === 'measure' && isDrawingMeasure && localMeasure) {
      setIsDrawingMeasure(false);
      // Persist measurements in store or keep locally
      setLocalMeasure(null);
    }
  };

  const handleTouchStart = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    
    const touch1 = e.evt.touches[0];
    const touch2 = e.evt.touches[1];
    
    if (touch1 && touch2) {
      // Multi-touch pinch zoom
      const dist = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      stage.setAttr('lastDist', dist);
    } else if (touch1) {
      // Single touch pan or select/measure
      const isStageClicked = e.target === stageRef.current || e.target.name() === 'background-grid';
      if (toolMode === 'pan' || (toolMode === 'select' && isStageClicked)) {
        setIsPanning(true);
        setPanStart({ x: touch1.clientX - viewState.x, y: touch1.clientY - viewState.y });
      } else if (toolMode === 'measure') {
        const pointer = stage.getPointerPosition();
        if (!pointer) return;
        const scale = viewState.zoom;
        const canvasX = (pointer.x - viewState.x) / scale;
        const canvasY = (pointer.y - viewState.y) / scale;
        setIsDrawingMeasure(true);
        setLocalMeasure({
          start: { x: canvasX, y: canvasY },
          end: { x: canvasX, y: canvasY },
        });
      } else if (isStageClicked && toolMode === 'select') {
        setSelectedIds([]);
      }
    }
  };

  const handleTouchMove = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const stage = stageRef.current;
    if (!stage) return;
    
    const touch1 = e.evt.touches[0];
    const touch2 = e.evt.touches[1];
    
    if (touch1 && touch2) {
      // Pinch to zoom
      const dist = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );
      const lastDist = stage.getAttr('lastDist');
      if (lastDist) {
        const scaleBy = dist / lastDist;
        let newScale = viewState.zoom * scaleBy;
        newScale = Math.max(0.1, Math.min(10, newScale));
        
        // Center the zoom on midpoint of the two touches
        const center = {
          x: (touch1.clientX + touch2.clientX) / 2,
          y: (touch1.clientY + touch2.clientY) / 2,
        };
        
        const mousePointTo = {
          x: (center.x - viewState.x) / viewState.zoom,
          y: (center.y - viewState.y) / viewState.zoom,
        };
        
        setViewState({
          zoom: newScale,
          x: center.x - mousePointTo.x * newScale,
          y: center.y - mousePointTo.y * newScale,
        });
        stage.setAttr('lastDist', dist);
      }
    } else if (touch1) {
      // Single finger drag/pan/measure
      if (isPanning) {
        setViewState({
          x: touch1.clientX - panStart.x,
          y: touch1.clientY - panStart.y,
        });
      } else if (toolMode === 'measure' && isDrawingMeasure && localMeasure) {
        const pointer = stage.getPointerPosition();
        if (!pointer) return;
        const scale = viewState.zoom;
        const canvasX = (pointer.x - viewState.x) / scale;
        const canvasY = (pointer.y - viewState.y) / scale;
        setLocalMeasure({
          ...localMeasure,
          end: { x: canvasX, y: canvasY },
        });
      }
    }
  };

  const handleTouchEnd = () => {
    setIsPanning(false);
    const stage = stageRef.current;
    if (stage) {
      stage.setAttr('lastDist', 0);
    }
    if (toolMode === 'measure' && isDrawingMeasure && localMeasure) {
      setIsDrawingMeasure(false);
      setLocalMeasure(null);
    }
  };

  // Helper calculation for display distances
  const getDistanceInMeters = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
    const dx = p1.x - p2.x;
    const dy = p1.y - p2.y;
    const pixels = Math.sqrt(dx * dx + dy * dy);
    return (pixels / PIXELS_PER_METER).toFixed(2);
  };

  // Interactive helper for rotation and drag adjustments
  const handleObjectDrag = (id: string, newX: number, newY: number) => {
    useCinePlanStore.getState().updateObjectLocally(id, {
      x: getSnappedValue(newX),
      y: getSnappedValue(newY),
    });
  };

  const handleObjectDragEnd = (id: string, newX: number, newY: number) => {
    updateObject(id, {
      x: getSnappedValue(newX),
      y: getSnappedValue(newY),
    });
  };

  return (
    <div 
      ref={containerRef}
      className={`w-full h-full relative overflow-hidden outline-none bg-[#111115] dark:bg-[#09090b] ${
        toolMode === 'pan' ? 'cursor-grab active:cursor-grabbing' : 
        toolMode === 'measure' ? 'cursor-crosshair' : 'cursor-default'
      }`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {/* Tape Measure overlay banner */}
      {toolMode === 'measure' && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 bg-amber-500 text-black px-4 py-1.5 rounded-full text-xs font-bold shadow-lg flex items-center gap-1.5 border border-amber-400">
          <span>Modo de Medição Ativo:</span>
          <span className="font-medium">Clique e arraste no canvas para medir distâncias reais de set em metros (Escala: 1m = 50px).</span>
        </div>
      )}

      {/* Infinite Stage */}
      <Stage
        ref={stageRef}
        width={dimensions.width}
        height={dimensions.height}
        scaleX={viewState.zoom}
        scaleY={viewState.zoom}
        x={viewState.x}
        y={viewState.y}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        <Layer>
          {/* Subtly beautiful blueprint background grid */}
          <Group name="background-grid">
            {/* Major dark blueprint panel background */}
            <Rect 
              x={-5000} 
              y={-5000} 
              width={10000} 
              height={10000} 
              fill="#18181b" 
              opacity={0.97} 
            />
            {/* Grid helper dots/lines */}
            {Array.from({ length: 400 }).map((_, i) => {
              const pos = (i - 200) * 25;
              return (
                <React.Fragment key={`grid-${i}`}>
                  {/* Vertical lines */}
                  <Line
                    points={[pos, -5000, pos, 5000]}
                    stroke={pos % 100 === 0 ? '#27272a' : '#1e1e24'}
                    strokeWidth={pos % 100 === 0 ? 1 : 0.5}
                    opacity={pos % 100 === 0 ? 0.8 : 0.4}
                  />
                  {/* Horizontal lines */}
                  <Line
                    points={[-5000, pos, 5000, pos]}
                    stroke={pos % 100 === 0 ? '#27272a' : '#1e1e24'}
                    strokeWidth={pos % 100 === 0 ? 1 : 0.5}
                    opacity={pos % 100 === 0 ? 0.8 : 0.4}
                  />
                </React.Fragment>
              );
            })}
          </Group>

          {/* Render Cones (Light cones & Camera fields of view) in lower depth layer */}
          {showCones && objects.map(obj => {
            if (obj.hidden || obj.type !== 'light') return null;
            const beam = obj.beamAngle || 60;
            const intensity = (obj.intensity || 100) / 100;
            const tempColor = kelvinToColor(obj.temperature || 5600);
            
            return (
              <Arc
                key={`beam-${obj.id}`}
                x={obj.x}
                y={obj.y}
                innerRadius={0}
                outerRadius={150 + (obj.intensity || 100) * 1.2}
                angle={beam}
                rotation={obj.rotation - beam / 2}
                fill={tempColor}
                opacity={intensity * 0.18}
                listening={false}
              />
            );
          })}

          {showFovs && objects.map(obj => {
            if (obj.hidden || obj.type !== 'camera') return null;
            const fov = obj.fov || 45;
            const depth = 280; // Distance of camera cone
            
            return (
              <Arc
                key={`fov-${obj.id}`}
                x={obj.x}
                y={obj.y}
                innerRadius={0}
                outerRadius={depth}
                angle={fov}
                rotation={obj.rotation - fov / 2}
                fill="#3b82f6"
                opacity={0.06}
                listening={false}
              />
            );
          })}

          {/* Render custom elements */}
          {objects.map((obj) => {
            if (obj.hidden) return null;
            const isSelected = selectedIds.includes(obj.id);

            return (
              <Group
                key={obj.id}
                x={obj.x}
                y={obj.y}
                rotation={obj.rotation}
                draggable={toolMode === 'select' && !obj.locked}
                onDragMove={(e) => handleObjectDrag(obj.id, e.target.x(), e.target.y())}
                onDragEnd={(e) => handleObjectDragEnd(obj.id, e.target.x(), e.target.y())}
                onClick={(e) => {
                  e.cancelBubble = true;
                  if (toolMode === 'eraser') {
                    useCinePlanStore.getState().setSelectedIds([obj.id]);
                    useCinePlanStore.getState().deleteSelected();
                    return;
                  }
                  if (toolMode === 'select') {
                    if (e.evt.ctrlKey || e.evt.metaKey) {
                      if (isSelected) {
                        setSelectedIds(selectedIds.filter(id => id !== obj.id));
                      } else {
                        setSelectedIds([...selectedIds, obj.id]);
                      }
                    } else {
                      setSelectedIds([obj.id]);
                    }
                  }
                }}
                onTap={(e) => {
                  e.cancelBubble = true;
                  if (toolMode === 'eraser') {
                    useCinePlanStore.getState().setSelectedIds([obj.id]);
                    useCinePlanStore.getState().deleteSelected();
                    return;
                  }
                  if (toolMode === 'select') {
                    setSelectedIds([obj.id]);
                  }
                }}
              >
                {/* Visual Camera representation */}
                {obj.type === 'camera' && (
                  <Group>
                    {/* FOV Outer Cone edges */}
                    {showFovs && (
                      <Line
                        points={[0, 0, 100, -25, 0, 0, 100, 25]}
                        stroke="#2563eb"
                        strokeWidth={1}
                        dash={[4, 4]}
                        opacity={0.4}
                        listening={false}
                      />
                    )}
                    
                    {/* Film Magazine (Back) */}
                    <Rect
                      x={-obj.width / 2 - 8}
                      y={-10}
                      width={8}
                      height={20}
                      fill="#27272a"
                      cornerRadius={[4, 0, 0, 4]}
                    />

                    {/* Camera Body shape */}
                    <Rect
                      x={-obj.width / 2}
                      y={-obj.height / 2}
                      width={obj.width}
                      height={obj.height}
                      fill={obj.color}
                      cornerRadius={6}
                      stroke={isSelected ? '#ffffff' : '#111115'}
                      strokeWidth={isSelected ? 2 : 1}
                      shadowColor="black"
                      shadowBlur={6}
                      shadowOpacity={0.4}
                    />
                    
                    {/* Lens Mount */}
                    <Rect
                      x={obj.width / 2}
                      y={-10}
                      width={6}
                      height={20}
                      fill="#374151"
                    />

                    {/* Lens block */}
                    <Rect
                      x={obj.width / 2 + 6}
                      y={-8}
                      width={12}
                      height={16}
                      fill="#18181b"
                      stroke="#4b5563"
                      strokeWidth={1}
                      cornerRadius={2}
                    />
                    
                    {/* Matte Box */}
                    <Rect
                      x={obj.width / 2 + 18}
                      y={-12}
                      width={8}
                      height={24}
                      fill="#09090b"
                      cornerRadius={2}
                    />

                    {/* Viewfinder block */}
                    <Rect
                      x={-obj.width / 2 + 5}
                      y={-obj.height / 2 - 8}
                      width={12}
                      height={8}
                      fill="#374151"
                      cornerRadius={2}
                    />

                    {/* Camera Label / Custom identifier */}
                    <Text
                      text={obj.name}
                      x={-50}
                      y={obj.height / 2 + 6}
                      width={100}
                      align="center"
                      fontSize={10}
                      fontFamily="Inter, system-ui"
                      fill="#e4e4e7"
                      fontStyle="bold"
                    />
                  </Group>
                )}

                {/* Visual Light representation */}
                {obj.type === 'light' && (
                  <Group>
                    {/* Light Stand/Base */}
                    <Line
                      points={[-8, obj.height / 2 + 4, 8, obj.height / 2 + 4]}
                      stroke="#27272a"
                      strokeWidth={3}
                      lineCap="round"
                    />
                    
                    {/* Circular lamp bulb */}
                    <Circle
                      x={0}
                      y={0}
                      radius={obj.width / 2}
                      fill={obj.color}
                      stroke={isSelected ? '#ffffff' : '#111115'}
                      strokeWidth={isSelected ? 2 : 1}
                      shadowColor={obj.color}
                      shadowBlur={10}
                      shadowOpacity={0.6}
                    />

                    {/* Softbox / Diffusion Indicator */}
                    {obj.diffusion && (
                      <Rect
                        x={obj.width / 2 + 2}
                        y={-obj.height * 0.8}
                        width={6}
                        height={obj.height * 1.6}
                        fill="#ffffff"
                        opacity={0.8}
                        cornerRadius={2}
                        stroke="#111115"
                        strokeWidth={1}
                      />
                    )}

                    {/* Direction arrow inside the lamp */}
                    <Line
                      points={[0, 0, obj.width / 2 + 4, 0]}
                      stroke="#111115"
                      strokeWidth={2}
                    />
                    
                    <Line
                      points={[obj.width / 2 + 1, -3, obj.width / 2 + 4, 0, obj.width / 2 + 1, 3]}
                      stroke="#111115"
                      strokeWidth={2}
                    />

                    {/* Light Role and Label */}
                    <Text
                      text={`${obj.name}${obj.role && obj.role !== 'none' ? ` (${obj.role.toUpperCase()})` : ''}`}
                      x={-60}
                      y={obj.height / 2 + 8}
                      width={120}
                      align="center"
                      fontSize={10}
                      fontFamily="Inter, system-ui"
                      fill="#f4f4f5"
                      fontStyle="bold"
                    />
                  </Group>
                )}

                {/* Visual Actor representation */}
                {obj.type === 'actor' && (
                  <Group>
                    {/* Actor Shoulder Line */}
                    <Line
                      points={[-obj.width / 2, 0, obj.width / 2, 0]}
                      stroke={obj.color}
                      strokeWidth={10}
                      lineCap="round"
                      opacity={0.7}
                    />

                    {/* Actor Main Circle Head */}
                    <Circle
                      x={0}
                      y={2}
                      radius={obj.width * 0.35}
                      fill={obj.color}
                      stroke={isSelected ? '#ffffff' : '#111115'}
                      strokeWidth={isSelected ? 2 : 1.5}
                      shadowColor="black"
                      shadowBlur={4}
                      shadowOpacity={0.4}
                    />

                    {/* Eye Nose pointer direction */}
                    <Line
                      points={[obj.width * 0.15, -obj.width * 0.1, obj.width * 0.45, 2, obj.width * 0.15, obj.width * 0.1 + 4]}
                      fill="#1e293b"
                      closed={true}
                    />

                    {/* Actor label */}
                    <Text
                      text={obj.name}
                      x={-50}
                      y={obj.height / 2 + 8}
                      width={100}
                      align="center"
                      fontSize={10}
                      fontFamily="Inter, system-ui"
                      fill="#f4f4f5"
                      fontStyle="bold"
                    />
                  </Group>
                )}

                {/* Visual Grip representation */}
                {obj.type === 'grip' && (
                  <Group>
                    {/* Draw grip structures like flags / frames / stands */}
                    {obj.subType === 'Flag' ? (
                      <Rect
                        x={-obj.width / 2}
                        y={-obj.height / 2}
                        width={obj.width}
                        height={obj.height}
                        fill="#111115"
                        stroke={isSelected ? '#ffffff' : obj.color}
                        strokeWidth={isSelected ? 2 : 1}
                      />
                    ) : (
                      // CStand Tripod leg visual
                      <Group>
                        <Circle
                          x={0}
                          y={0}
                          radius={6}
                          fill={obj.color}
                          stroke="#ffffff"
                          strokeWidth={1}
                        />
                        <Line
                          points={[0, 0, -12, 10, 0, 0, 12, 10, 0, 0, 0, -15]}
                          stroke={obj.color}
                          strokeWidth={2}
                        />
                      </Group>
                    )}

                    <Text
                      text={obj.name}
                      x={-50}
                      y={obj.height / 2 + 8}
                      width={100}
                      align="center"
                      fontSize={9}
                      fontFamily="Inter, system-ui"
                      fill="#d4d4d8"
                    />
                  </Group>
                )}

                {/* Visual Set Props / Furniture */}
                {obj.type === 'prop' && (
                  <Group>
                    {/* Main Base structure of prop */}
                    <Rect
                      x={-obj.width / 2}
                      y={-obj.height / 2}
                      width={obj.width}
                      height={obj.height}
                      fill={obj.color}
                      cornerRadius={6}
                      stroke={isSelected ? '#ffffff' : '#374151'}
                      strokeWidth={isSelected ? 2 : 1}
                      opacity={0.9}
                      shadowColor="black"
                      shadowBlur={4}
                      shadowOffset={{ x: 2, y: 2 }}
                      shadowOpacity={0.2}
                    />

                    {/* Highly-detailed styling based on subType */}
                    {/* Sofa / Couch */}
                    {(obj.subType?.toLowerCase() === 'sofa') && (
                      <Group>
                        {/* Left Armrest */}
                        <Rect
                          x={-obj.width / 2}
                          y={-obj.height / 2}
                          width={Math.min(16, obj.width * 0.15)}
                          height={obj.height}
                          fill="#18181b"
                          opacity={0.35}
                          cornerRadius={4}
                        />
                        {/* Right Armrest */}
                        <Rect
                          x={obj.width / 2 - Math.min(16, obj.width * 0.15)}
                          y={-obj.height / 2}
                          width={Math.min(16, obj.width * 0.15)}
                          height={obj.height}
                          fill="#18181b"
                          opacity={0.35}
                          cornerRadius={4}
                        />
                        {/* Backrest */}
                        <Rect
                          x={-obj.width / 2}
                          y={-obj.height / 2}
                          width={obj.width}
                          height={Math.min(14, obj.height * 0.25)}
                          fill="#18181b"
                          opacity={0.4}
                          cornerRadius={4}
                        />
                        {/* Cushion separations for premium aesthetic */}
                        {obj.width > 80 ? (
                          <Group>
                            <Line
                              points={[0, -obj.height / 2 + 10, 0, obj.height / 2]}
                              stroke="#18181b"
                              strokeWidth={1.5}
                              opacity={0.3}
                            />
                            {obj.width > 110 && (
                              <Group>
                                <Line
                                  points={[-obj.width / 6, -obj.height / 2 + 10, -obj.width / 6, obj.height / 2]}
                                  stroke="#18181b"
                                  strokeWidth={1.5}
                                  opacity={0.3}
                                />
                                <Line
                                  points={[obj.width / 6, -obj.height / 2 + 10, obj.width / 6, obj.height / 2]}
                                  stroke="#18181b"
                                  strokeWidth={1.5}
                                  opacity={0.3}
                                />
                              </Group>
                            )}
                          </Group>
                        ) : null}
                      </Group>
                    )}

                    {/* Chair / Desk Chair / Stool */}
                    {(obj.subType?.toLowerCase() === 'chair') && (
                      <Group>
                        {/* Circular backrest accent */}
                        <Rect
                          x={-obj.width * 0.4}
                          y={-obj.height * 0.45}
                          width={obj.width * 0.8}
                          height={obj.height * 0.2}
                          fill="#09090b"
                          opacity={0.3}
                          cornerRadius={2}
                        />
                        {/* Seat cushion border padding */}
                        <Circle
                          x={0}
                          y={0}
                          radius={obj.width * 0.3}
                          fill="#000000"
                          opacity={0.15}
                        />
                      </Group>
                    )}

                    {/* Table / Desk */}
                    {(obj.subType?.toLowerCase() === 'table') && (
                      <Group>
                        {/* Elegant wood/glass overlay bevel */}
                        <Rect
                          x={-obj.width / 2 + 4}
                          y={-obj.height / 2 + 4}
                          width={obj.width - 8}
                          height={obj.height - 8}
                          stroke="#ffffff"
                          strokeWidth={1}
                          opacity={0.15}
                          cornerRadius={3}
                        />
                        {/* Small round visual layout items like plates or computers */}
                        {obj.width >= 100 && (
                          <Group>
                            {/* Plates outline for lunch scene realism */}
                            <Circle x={-obj.width * 0.25} y={0} radius={8} stroke="#ffffff" strokeWidth={1} opacity={0.2} />
                            <Circle x={obj.width * 0.25} y={0} radius={8} stroke="#ffffff" strokeWidth={1} opacity={0.2} />
                            <Rect x={-15} y={-8} width={30} height={16} stroke="#ffffff" strokeWidth={1} opacity={0.15} cornerRadius={2} />
                          </Group>
                        )}
                      </Group>
                    )}

                    {/* Bed (Casal/Solteiro) */}
                    {(obj.subType?.toLowerCase() === 'bed') && (
                      <Group>
                        {/* Folded Sheet/Blanket layout at bottom half */}
                        <Rect
                          x={-obj.width / 2}
                          y={0}
                          width={obj.width}
                          height={obj.height / 2}
                          fill="#ffffff"
                          opacity={0.15}
                          cornerRadius={[0, 0, 4, 4]}
                        />
                        {/* Pillow 1 */}
                        <Rect
                          x={-obj.width * 0.38}
                          y={-obj.height / 2 + 10}
                          width={obj.width * 0.3}
                          height={obj.height * 0.22}
                          fill="#ffffff"
                          opacity={0.7}
                          cornerRadius={3}
                          stroke="#111115"
                          strokeWidth={0.5}
                        />
                        {/* Pillow 2 (only for double bed) */}
                        {obj.width > 90 && (
                          <Rect
                            x={obj.width * 0.08}
                            y={-obj.height / 2 + 10}
                            width={obj.width * 0.3}
                            height={obj.height * 0.22}
                            fill="#ffffff"
                            opacity={0.7}
                            cornerRadius={3}
                            stroke="#111115"
                            strokeWidth={0.5}
                          />
                        )}
                        {/* Headboard wood decoration */}
                        <Rect
                          x={-obj.width / 2}
                          y={-obj.height / 2}
                          width={obj.width}
                          height={6}
                          fill="#18181b"
                          opacity={0.5}
                        />
                      </Group>
                    )}

                    {/* Plant/Foliage Potted Deco */}
                    {(obj.subType?.toLowerCase() === 'plant') && (
                      <Group>
                        {/* Central Terracotta Pot */}
                        <Circle x={0} y={0} radius={Math.min(obj.width, obj.height) * 0.2} fill="#d97706" stroke="#451a03" strokeWidth={1} />
                        {/* Overlapping botanical leaf shapes from above */}
                        {Array.from({ length: 7 }).map((_, idx) => {
                          const angle = (idx * 360) / 7;
                          const rad = angle * (Math.PI / 180);
                          const leafLength = Math.min(obj.width, obj.height) * 0.45;
                          const leafX = Math.cos(rad) * (leafLength * 0.6);
                          const leafY = Math.sin(rad) * (leafLength * 0.6);
                          return (
                            <Circle
                              key={`leaf-${idx}`}
                              x={leafX}
                              y={leafY}
                              radius={leafLength * 0.35}
                              fill="#047857"
                              opacity={0.55}
                            />
                          );
                        })}
                      </Group>
                    )}

                    {/* TV & Electronics Panel */}
                    {(obj.subType?.toLowerCase() === 'tv') && (
                      <Group>
                        {/* Soundbar or rack shelves */}
                        <Rect
                          x={-obj.width * 0.4}
                          y={-obj.height * 0.3}
                          width={obj.width * 0.8}
                          height={obj.height * 0.6}
                          fill="#09090b"
                          opacity={0.3}
                          cornerRadius={2}
                        />
                        {/* Ultra thin high tech flat panel glass line */}
                        <Line
                          points={[-obj.width / 2 + 5, 0, obj.width / 2 - 5, 0]}
                          stroke="#00f2fe"
                          strokeWidth={2}
                          shadowColor="#00f2fe"
                          shadowBlur={4}
                          opacity={0.8}
                        />
                      </Group>
                    )}

                    {/* Car / Motocicleta / Bicicleta */}
                    {(obj.subType?.toLowerCase() === 'car') && (
                      <Group>
                        {/* Aerodynamic wheels layout */}
                        <Rect x={-obj.width / 2 - 4} y={-obj.height * 0.3} width={4} height={obj.height * 0.18} fill="#09090b" cornerRadius={1} />
                        <Rect x={obj.width / 2} y={-obj.height * 0.3} width={4} height={obj.height * 0.18} fill="#09090b" cornerRadius={1} />
                        <Rect x={-obj.width / 2 - 4} y={obj.height * 0.2} width={4} height={obj.height * 0.18} fill="#09090b" cornerRadius={1} />
                        <Rect x={obj.width / 2} y={obj.height * 0.2} width={4} height={obj.height * 0.18} fill="#09090b" cornerRadius={1} />
                        
                        {/* Rear window glass */}
                        <Rect
                          x={-obj.width * 0.35}
                          y={obj.height * 0.15}
                          width={obj.width * 0.7}
                          height={obj.height * 0.15}
                          fill="#38bdf8"
                          opacity={0.6}
                          cornerRadius={3}
                        />
                        {/* Windshield front glass */}
                        <Rect
                          x={-obj.width * 0.35}
                          y={-obj.height * 0.2}
                          width={obj.width * 0.7}
                          height={obj.height * 0.18}
                          fill="#38bdf8"
                          opacity={0.6}
                          cornerRadius={3}
                        />
                        {/* Glowing Headlights at the front */}
                        <Circle x={-obj.width * 0.3} y={-obj.height / 2 + 2} radius={4} fill="#fef08a" shadowColor="#fef08a" shadowBlur={10} opacity={0.9} />
                        <Circle x={obj.width * 0.3} y={-obj.height / 2 + 2} radius={4} fill="#fef08a" shadowColor="#fef08a" shadowBlur={10} opacity={0.9} />
                        {/* Glowing Taillights at the rear */}
                        <Rect x={-obj.width * 0.35} y={obj.height / 2 - 3} width={8} height={2} fill="#ef4444" opacity={0.9} />
                        <Rect x={obj.width * 0.35 - 8} y={obj.height / 2 - 3} width={8} height={2} fill="#ef4444" opacity={0.9} />
                      </Group>
                    )}

                    {/* Wardrobe / Armário */}
                    {(obj.subType?.toLowerCase() === 'wardrobe') && (
                      <Group>
                        {/* Drawer pull lines */}
                        <Line points={[-obj.width / 2 + 10, -obj.height * 0.1, obj.width / 2 - 10, -obj.height * 0.1]} stroke="#18181b" strokeWidth={1} opacity={0.3} />
                        <Line points={[-obj.width / 2 + 10, obj.height * 0.1, obj.width / 2 - 10, obj.height * 0.1]} stroke="#18181b" strokeWidth={1} opacity={0.3} />
                      </Group>
                    )}

                    {/* Wardrobe/Misc Custom Piano keys details */}
                    {(obj.name.toLowerCase().includes('piano')) && (
                      <Group>
                        {/* Black and white keys along the front of the piano */}
                        <Rect
                          x={-obj.width / 2 + 4}
                          y={obj.height / 2 - 8}
                          width={obj.width - 8}
                          height={6}
                          fill="#ffffff"
                        />
                        {Array.from({ length: 12 }).map((_, i) => {
                          const xPos = -obj.width / 2 + 6 + (i * (obj.width - 12)) / 12;
                          return (
                            <Line
                              key={`piano-key-${i}`}
                              points={[xPos, obj.height / 2 - 8, xPos, obj.height / 2 - 2]}
                              stroke="#000000"
                              strokeWidth={0.5}
                            />
                          );
                        })}
                      </Group>
                    )}

                    {/* Traffic Cone */}
                    {(obj.name.toLowerCase().includes('cone')) && (
                      <Group>
                        <Circle x={0} y={0} radius={obj.width * 0.3} fill="#ffffff" stroke="#f97316" strokeWidth={2} />
                        <Circle x={0} y={0} radius={obj.width * 0.15} fill="#f97316" />
                      </Group>
                    )}

                    {/* Text Label on top of the props */}
                    <Text
                      text={obj.name}
                      x={-obj.width / 2}
                      y={obj.subType?.toLowerCase() === 'bed' ? -obj.height / 2 + 40 : -4}
                      width={obj.width}
                      align="center"
                      fontSize={8.5}
                      fontFamily="Inter, system-ui"
                      fill="#ffffff"
                      fontStyle="bold"
                      listening={false}
                    />
                  </Group>
                )}

                {/* Visual Walls / Scenic Structures */}
                {obj.type === 'structure' && (
                  <Group>
                    {obj.subType === 'Wall' ? (
                      <Rect
                        x={-obj.width / 2}
                        y={-obj.height / 2}
                        width={obj.width}
                        height={obj.height}
                        fill="#3f3f46"
                        stroke={isSelected ? '#ffffff' : '#71717a'}
                        strokeWidth={isSelected ? 2 : 1}
                        shadowColor="black"
                        shadowBlur={2}
                      />
                    ) : obj.subType === 'Door' ? (
                      <Group>
                        {/* Frame */}
                        <Line points={[-obj.width / 2, 0, obj.width / 2, 0]} stroke="#e4e4e7" strokeWidth={3} />
                        {/* Door swing arc */}
                        <Arc
                          x={-obj.width / 2}
                          y={0}
                          innerRadius={0}
                          outerRadius={obj.width}
                          angle={90}
                          rotation={0}
                          stroke="#e4e4e7"
                          strokeWidth={1}
                          dash={[3, 3]}
                        />
                        {/* Panel */}
                        <Line points={[-obj.width / 2, 0, -obj.width / 2, -obj.width]} stroke="#f4f4f5" strokeWidth={2} />
                      </Group>
                    ) : (
                      // Generic structure
                      <Rect
                        x={-obj.width / 2}
                        y={-obj.height / 2}
                        width={obj.width}
                        height={obj.height}
                        fill="#27272a"
                        stroke={isSelected ? '#ffffff' : '#52525b'}
                        strokeWidth={isSelected ? 2 : 1}
                      />
                    )}

                    <Text
                      text={obj.name}
                      x={-obj.width / 2}
                      y={obj.height / 2 + 6}
                      width={obj.width}
                      align="center"
                      fontSize={9}
                      fontFamily="Inter, system-ui"
                      fill="#a1a1aa"
                    />
                  </Group>
                )}

                {/* Locked Indicator */}
                {obj.locked && (
                  <Circle
                    x={-obj.width / 2}
                    y={-obj.height / 2}
                    radius={5}
                    fill="#f59e0b"
                  />
                )}

                {/* Quick interactive rotation knob for desk convenience */}
                {isSelected && !obj.locked && (
                  <Group x={0} y={0}>
                    {/* Rotation line */}
                    <Line
                      points={[obj.width / 2, 0, obj.width / 2 + 20, 0]}
                      stroke="#3b82f6"
                      strokeWidth={1.5}
                    />
                    {/* Handle circle */}
                    <Circle
                      x={obj.width / 2 + 20}
                      y={0}
                      radius={5}
                      fill="#3b82f6"
                      stroke="#ffffff"
                      strokeWidth={1}
                      dragOnPop={false}
                      draggable={true}
                      onDragMove={(e) => {
                        const node = e.target;
                        const pointerPos = stageRef.current?.getPointerPosition();
                        if (!pointerPos) return;

                        // Calculate angle relative to object center
                        const scale = viewState.zoom;
                        const objectCenterX = obj.x * scale + viewState.x;
                        const objectCenterY = obj.y * scale + viewState.y;

                        const radians = Math.atan2(
                          pointerPos.y - objectCenterY,
                          pointerPos.x - objectCenterX
                        );
                        let degrees = radians * (180 / Math.PI);
                        if (degrees < 0) degrees += 360;

                        useCinePlanStore.getState().updateObjectLocally(obj.id, { rotation: getSnappedValue(degrees, 15) });
                        
                        // Reset local handle position to stop infinite offset
                        node.x(obj.width / 2 + 20);
                        node.y(0);
                      }}
                      onDragEnd={() => {
                        updateObject(obj.id, { rotation: Math.round(obj.rotation) });
                      }}
                    />
                  </Group>
                )}
              </Group>
            );
          })}

          {/* Actor movement paths: Draw animated trails from starting coordinates to end targets */}
          {showMovementLines && objects.map(obj => {
            if (obj.hidden || obj.type !== 'actor' || !obj.showMovementLine || obj.movementEndX === undefined) return null;
            
            return (
              <Group key={`move-path-${obj.id}`}>
                {/* Trail line */}
                <Line
                  points={[obj.x, obj.y, obj.movementEndX, obj.movementEndY || obj.y]}
                  stroke="#10b981"
                  strokeWidth={2}
                  dash={[5, 5]}
                  opacity={0.8}
                />
                
                {/* Target node */}
                <Circle
                  x={obj.movementEndX}
                  y={obj.movementEndY || obj.y}
                  radius={8}
                  fill="transparent"
                  stroke="#10b981"
                  strokeWidth={2}
                  draggable={toolMode === 'select' && !obj.locked}
                  onDragMove={(e) => {
                    useCinePlanStore.getState().updateObjectLocally(obj.id, {
                      movementEndX: getSnappedValue(e.target.x()),
                      movementEndY: getSnappedValue(e.target.y()),
                    });
                  }}
                  onDragEnd={(e) => {
                    updateObject(obj.id, {
                      movementEndX: getSnappedValue(e.target.x()),
                      movementEndY: getSnappedValue(e.target.y()),
                    });
                  }}
                />
                
                {/* Visual Label */}
                <Text
                  text={`Destino: ${obj.name}`}
                  x={obj.movementEndX - 50}
                  y={(obj.movementEndY || obj.y) - 18}
                  width={100}
                  align="center"
                  fontSize={8}
                  fontFamily="Inter, system-ui"
                  fill="#10b981"
                  fontStyle="bold"
                />
              </Group>
            );
          })}

          {/* Tape Measure Active visual */}
          {toolMode === 'measure' && localMeasure && (
            <Group>
              <Line
                points={[
                  localMeasure.start.x, 
                  localMeasure.start.y, 
                  localMeasure.end.x, 
                  localMeasure.end.y
                ]}
                stroke="#fbbf24"
                strokeWidth={2.5}
                dash={[6, 4]}
              />
              {/* Start dot */}
              <Circle
                x={localMeasure.start.x}
                y={localMeasure.start.y}
                radius={5}
                fill="#fbbf24"
              />
              {/* End dot */}
              <Circle
                x={localMeasure.end.x}
                y={localMeasure.end.y}
                radius={5}
                fill="#fbbf24"
              />
              {/* Floating display text */}
              <Text
                text={`${getDistanceInMeters(localMeasure.start, localMeasure.end)} metros`}
                x={(localMeasure.start.x + localMeasure.end.x) / 2 - 50}
                y={(localMeasure.start.y + localMeasure.end.y) / 2 - 15}
                width={100}
                align="center"
                fontSize={11}
                fontStyle="bold"
                fontFamily="Inter, system-ui"
                fill="#fbbf24"
              />
            </Group>
          )}
        </Layer>
      </Stage>

      {exportedImg && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4" id="export-modal">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl max-w-xl w-full p-6 text-center shadow-2xl flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-200">
            <h3 className="text-lg font-bold text-white font-sans tracking-tight">Exportação Concluída</h3>
            <p className="text-sm text-zinc-400">
              No <strong className="text-emerald-400">Android/Celular</strong>, toque e segure na imagem abaixo para <strong>Salvar ou Compartilhar</strong>. No computador, o download do arquivo foi iniciado automaticamente.
            </p>
            <div className="relative border border-zinc-700 rounded-lg overflow-hidden max-h-[50vh] max-w-full shadow-inner bg-zinc-950">
              <img
                src={exportedImg}
                alt="Cineplan Export"
                className="max-h-[48vh] max-w-full object-contain mx-auto"
                referrerPolicy="no-referrer"
              />
            </div>
            <button
              onClick={() => setExportedImg(null)}
              className="mt-2 w-full sm:w-auto px-6 py-2.5 bg-emerald-500 hover:bg-emerald-600 active:bg-emerald-700 text-black font-semibold rounded-lg text-sm transition-all duration-150 shadow-md shadow-emerald-500/10"
              id="close-export-btn"
            >
              Concluído / Fechar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
