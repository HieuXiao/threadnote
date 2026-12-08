import { Circle, Group, Line } from 'react-konva';

import { computeThreadCurve } from '@/features/connections/threadGeometry';
import { type ConnectionDraft, type NoteCard, type ThreadColor } from '@/types';
import { THREAD_COLORS } from '@/utils/cardStyles';
import { getCardPinAnchor } from '@/utils/geometry';

interface KonvaDraftThreadProps {
  draft: ConnectionDraft;
  sourceCard: NoteCard;
  targetCard: NoteCard | null;
  color: ThreadColor;
}

export function KonvaDraftThread({
  draft,
  sourceCard,
  targetCard,
  color,
}: KonvaDraftThreadProps) {
  const start = getCardPinAnchor(sourceCard);
  const end = targetCard
    ? getCardPinAnchor(targetCard)
    : { x: draft.currentX, y: draft.currentY };

  const curve = computeThreadCurve(start, end, 0.0045);
  const token = THREAD_COLORS[color];

  return (
    <Group listening={false}>
      <Line
        points={curve.sampledPoints}
        stroke={token.highlight}
        strokeWidth={2.6}
        dash={targetCard ? undefined : [7, 5]}
        lineCap="round"
        lineJoin="round"
        opacity={0.9}
        shadowColor="rgba(28, 25, 23, 0.25)"
        shadowBlur={4}
        shadowOffsetY={2}
      />
      <Circle x={start.x} y={start.y} radius={7} fill={token.highlight} opacity={0.3} />
      <Circle
        x={end.x}
        y={end.y}
        radius={targetCard ? 9 : 5}
        fill={targetCard ? 'rgba(220, 38, 38, 0.2)' : token.highlight}
        stroke={token.highlight}
        strokeWidth={2}
      />
    </Group>
  );
}
