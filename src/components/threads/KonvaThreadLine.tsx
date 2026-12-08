import { memo, useMemo, useState } from 'react';
import { Circle, Group, Line, Rect, Text } from 'react-konva';
import { type KonvaEventObject } from 'konva/lib/Node';

import {
  computeThreadCurve,
  evaluateCurveAt,
  projectPointOntoCurve,
} from '@/features/connections/threadGeometry';
import { type NoteCard, type ThreadConnection } from '@/types';
import { THREAD_COLORS } from '@/utils/cardStyles';
import { getCardPinAnchor } from '@/utils/geometry';

interface KonvaThreadLineProps {
  thread: ThreadConnection;
  sourceCard: NoteCard;
  targetCard: NoteCard;
  isSelected: boolean;
  showShadows: boolean;
  onSelect: (threadId: string) => void;
  onStartMoveLabel: () => void;
  onMoveLabel: (threadId: string, nextPosition: number) => void;
}

export const KonvaThreadLine = memo(function KonvaThreadLine({
  thread,
  sourceCard,
  targetCard,
  isSelected,
  showShadows,
  onSelect,
  onStartMoveLabel,
  onMoveLabel,
}: KonvaThreadLineProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [labelHovered, setLabelHovered] = useState(false);

  const token = THREAD_COLORS[thread.color];

  const curve = useMemo(() => {
    const start = getCardPinAnchor(sourceCard);
    const end = getCardPinAnchor(targetCard);
    return computeThreadCurve(start, end);
  }, [sourceCard, targetCard]);

  const labelPoint = useMemo(
    () => evaluateCurveAt(curve.points, thread.labelPosition),
    [curve.points, thread.labelPosition],
  );

  const labelText = thread.label.trim();
  const labelWidth = useMemo(() => {
    if (!labelText) return 0;
    return Math.min(180, Math.max(58, labelText.length * 6.5 + 22));
  }, [labelText]);

  const strokeColor = isSelected || isHovered ? token.highlight : token.stroke;
  const strokeWidth = isSelected ? 3.2 : isHovered ? 2.8 : 2.3;

  const showForward = thread.direction === 'forward' || thread.direction === 'bidirectional';
  const showBackward = thread.direction === 'bidirectional';

  /**
   * Dragging the label pill slides it smoothly along the catenary string;
   * a quick click (< 4px travel) opens the Thread Editor modal.
   */
  const handleLabelMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    const stage = e.target.getStage();
    if (!stage) return;

    const startClientX = e.evt.clientX;
    const startClientY = e.evt.clientY;
    let didDrag = false;
    const container = stage.container();
    const rect = container.getBoundingClientRect();

    const handleWindowMove = (moveEvent: MouseEvent) => {
      const dist = Math.hypot(moveEvent.clientX - startClientX, moveEvent.clientY - startClientY);
      if (!didDrag && dist < 4) return;

      if (!didDrag) {
        didDrag = true;
        onStartMoveLabel();
        container.style.cursor = 'grabbing';
      }

      const pointerX = moveEvent.clientX - rect.left;
      const pointerY = moveEvent.clientY - rect.top;
      const worldX = (pointerX - stage.x()) / stage.scaleX();
      const worldY = (pointerY - stage.y()) / stage.scaleY();
      const nextT = projectPointOntoCurve(curve.points, { x: worldX, y: worldY });
      onMoveLabel(thread.id, nextT);
    };

    const handleWindowUp = () => {
      window.removeEventListener('mousemove', handleWindowMove);
      window.removeEventListener('mouseup', handleWindowUp);
      container.style.cursor = 'default';
      if (!didDrag) {
        onSelect(thread.id);
      }
    };

    window.addEventListener('mousemove', handleWindowMove);
    window.addEventListener('mouseup', handleWindowUp);
  };

  return (
    <Group>
      {/* Hit target & string body (click to edit thread) */}
      <Group
        onClick={(e) => {
          e.cancelBubble = true;
          onSelect(thread.id);
        }}
        onTap={(e) => {
          e.cancelBubble = true;
          onSelect(thread.id);
        }}
        onMouseEnter={(e) => {
          setIsHovered(true);
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'pointer';
        }}
        onMouseLeave={(e) => {
          setIsHovered(false);
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'default';
        }}
      >
        <Line
          points={curve.sampledPoints}
          stroke="rgba(0,0,0,0.001)"
          strokeWidth={14}
          lineCap="round"
          lineJoin="round"
        />

        {(isSelected || isHovered) && (
          <Line
            points={curve.sampledPoints}
            stroke={token.highlight}
            strokeWidth={isSelected ? 8 : 6}
            opacity={isSelected ? 0.28 : 0.16}
            lineCap="round"
            lineJoin="round"
            listening={false}
          />
        )}

        <Line
          points={curve.sampledPoints}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          lineCap="round"
          lineJoin="round"
          shadowEnabled={showShadows}
          shadowColor="rgba(28, 25, 23, 0.34)"
          shadowBlur={4}
          shadowOffsetX={1}
          shadowOffsetY={2.5}
          listening={false}
        />

        {/* Subtle knot rings tied around each pushpin */}
        <Circle
          x={curve.start.x}
          y={curve.start.y}
          radius={isSelected ? 8 : 4.2}
          stroke={strokeColor}
          strokeWidth={isSelected ? 2 : 1.5}
          fill={isSelected ? 'rgba(255, 253, 248, 0.45)' : undefined}
          listening={false}
        />
        <Circle
          x={curve.end.x}
          y={curve.end.y}
          radius={isSelected ? 8 : 4.2}
          stroke={strokeColor}
          strokeWidth={isSelected ? 2 : 1.5}
          fill={isSelected ? 'rgba(255, 253, 248, 0.45)' : undefined}
          listening={false}
        />

        {showForward && (
          <Group
            x={curve.forwardMarker.x}
            y={curve.forwardMarker.y}
            rotation={curve.forwardAngleDeg}
            listening={false}
          >
            <Line
              points={[-7, -4.5, 2, 0, -7, 4.5]}
              stroke={strokeColor}
              strokeWidth={2.2}
              lineCap="round"
              lineJoin="round"
            />
          </Group>
        )}

        {showBackward && (
          <Group
            x={curve.backwardMarker.x}
            y={curve.backwardMarker.y}
            rotation={curve.backwardAngleDeg}
            listening={false}
          >
            <Line
              points={[-7, -4.5, 2, 0, -7, 4.5]}
              stroke={strokeColor}
              strokeWidth={2.2}
              lineCap="round"
              lineJoin="round"
            />
          </Group>
        )}
      </Group>

      {/* Draggable Paper Tag Label along the String */}
      {labelText && (
        <Group
          x={labelPoint.x - labelWidth / 2}
          y={labelPoint.y - 11}
          onMouseDown={handleLabelMouseDown}
          onTap={(e) => {
            e.cancelBubble = true;
            onSelect(thread.id);
          }}
          onMouseEnter={(e) => {
            setLabelHovered(true);
            const stage = e.target.getStage();
            if (stage) stage.container().style.cursor = 'grab';
          }}
          onMouseLeave={(e) => {
            setLabelHovered(false);
            const stage = e.target.getStage();
            if (stage) stage.container().style.cursor = 'default';
          }}
        >
          <Rect
            width={labelWidth}
            height={22}
            cornerRadius={4}
            fill={token.tagBg}
            stroke={isSelected || labelHovered ? token.highlight : token.tagBorder}
            strokeWidth={isSelected || labelHovered ? 1.5 : 1}
            shadowEnabled={showShadows}
            shadowColor="rgba(28, 25, 23, 0.18)"
            shadowBlur={labelHovered ? 6 : 4}
            shadowOffsetY={2}
          />
          <Circle x={9} y={11} radius={2.4} fill={strokeColor} listening={false} />
          <Text
            x={16}
            y={5}
            width={labelWidth - 22}
            height={13}
            text={labelText}
            fontSize={10.5}
            fontStyle="600"
            fontFamily="Inter, Segoe UI, system-ui, sans-serif"
            fill={token.tagText}
            ellipsis
            wrap="none"
            listening={false}
          />
        </Group>
      )}
    </Group>
  );
});
