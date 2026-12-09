import { memo, useEffect, useRef, useState } from 'react';
import { Circle, Group, Image as KonvaImage, Line, Path, Rect, Text } from 'react-konva';
import { type Group as KonvaGroup } from 'konva/lib/Group';
import { type KonvaEventObject } from 'konva/lib/Node';

import { type NoteCard } from '@/types';
import { CARD_COLORS, CARD_TYPE_META } from '@/utils/cardStyles';
import { MIN_CARD_HEIGHT, MIN_CARD_WIDTH } from '@/utils/geometry';

const STANDARD_HEADER_HEIGHT = 52;
const IMAGE_HEADER_HEIGHT = 30;

interface KonvaNoteCardProps {
  card: NoteCard;
  isSelected: boolean;
  isSearchMatch: boolean;
  isDimmedBySearch: boolean;
  isConnectSource: boolean;
  isConnectTarget: boolean;
  showShadows: boolean;
  onSelect: (cardId: string, additive: boolean) => void;
  onOpenDetail: (cardId: string) => void;
  onDragStartCard: (cardId: string) => void;
  onDragMoveCard: (cardId: string, x: number, y: number) => void;
  onDragEndCard: (cardId: string, x: number, y: number) => void;
  onResizeStart: () => void;
  onResizeCard: (cardId: string, width: number, height: number) => void;
  onStartConnectDrag: (cardId: string, clientEvent: MouseEvent | TouchEvent) => void;
  onToggleTodoItem: (cardId: string, todoId: string) => void;
  onImageHoverMove?: (cardId: string, clientX: number, clientY: number) => void;
  onImageHoverEnd?: (cardId: string) => void;
}

function useLoadedImage(url?: string): {
  image: HTMLImageElement | null;
  status: 'empty' | 'loading' | 'loaded' | 'error';
} {
  const [loadedEntry, setLoadedEntry] = useState<{
    url: string;
    image: HTMLImageElement | null;
    status: 'loaded' | 'error';
  } | null>(null);

  useEffect(() => {
    if (!url) return;

    let cancelled = false;
    const img = new window.Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!cancelled) {
        setLoadedEntry({ url, image: img, status: 'loaded' });
      }
    };
    img.onerror = () => {
      if (!cancelled) {
        setLoadedEntry({ url, image: null, status: 'error' });
      }
    };
    img.src = url;

    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!url) {
    return { image: null, status: 'empty' };
  }

  if (loadedEntry && loadedEntry.url === url) {
    return { image: loadedEntry.image, status: loadedEntry.status };
  }

  return { image: null, status: 'loading' };
}

function computeCoverCrop(
  imgWidth: number,
  imgHeight: number,
  frameWidth: number,
  frameHeight: number,
) {
  if (imgWidth <= 0 || imgHeight <= 0 || frameWidth <= 0 || frameHeight <= 0) {
    return undefined;
  }
  const imgRatio = imgWidth / imgHeight;
  const frameRatio = frameWidth / frameHeight;

  if (imgRatio > frameRatio) {
    const cropWidth = imgHeight * frameRatio;
    return {
      x: (imgWidth - cropWidth) / 2,
      y: 0,
      width: cropWidth,
      height: imgHeight,
    };
  }

  const cropHeight = imgWidth / frameRatio;
  return {
    x: 0,
    y: (imgHeight - cropHeight) / 2,
    width: imgWidth,
    height: cropHeight,
  };
}

export const KonvaNoteCard = memo(function KonvaNoteCard({
  card,
  isSelected,
  isSearchMatch,
  isDimmedBySearch,
  isConnectSource,
  isConnectTarget,
  showShadows,
  onSelect,
  onOpenDetail,
  onDragStartCard,
  onDragMoveCard,
  onDragEndCard,
  onResizeStart,
  onResizeCard,
  onStartConnectDrag,
  onToggleTodoItem,
  onImageHoverMove,
  onImageHoverEnd,
}: KonvaNoteCardProps) {
  const groupRef = useRef<KonvaGroup | null>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [pinHovered, setPinHovered] = useState(false);

  const palette = CARD_COLORS[card.color];
  const typeMeta = CARD_TYPE_META[card.type];
  const isImageCard = card.type === 'image';
  const isCodeCard = card.type === 'code';
  const headerHeight = isImageCard ? IMAGE_HEADER_HEIGHT : STANDARD_HEADER_HEIGHT;

  const { image: loadedImg, status: imageStatus } = useLoadedImage(
    isImageCard ? card.imageUrl : undefined,
  );

  const cardSurface = isCodeCard && card.color === 'slate' ? '#1F232A' : palette.surface;
  const headerSurface = isCodeCard && card.color === 'slate' ? '#171A20' : palette.headerBg;
  const borderColor = isConnectTarget
    ? '#DC2626'
    : isSelected
      ? '#B91C1C'
      : isSearchMatch
        ? '#D97706'
        : palette.border;
  const borderWidth = isConnectTarget || isSelected || isSearchMatch ? 2 : 1;

  const pinX = card.width / 2;
  const pinY = 14;

  const handleHeaderMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    if (isImageCard) onImageHoverEnd?.(card.id);
    if (e.evt.button === 0 && groupRef.current) {
      const node = groupRef.current;
      node.draggable(true);
      node.startDrag(e.evt);
      const resetDraggable = () => {
        node.draggable(false);
      };
      window.addEventListener('mouseup', resetDraggable, { once: true });
    }
  };

  const handleHeaderClick = (e: KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    onSelect(card.id, e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey);
  };

  const handleBodyMouseDown = (e: KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    if (isImageCard) onImageHoverEnd?.(card.id);
  };

  const handleBodyClick = (e: KonvaEventObject<MouseEvent>) => {
    e.cancelBubble = true;
    if (isImageCard) onImageHoverEnd?.(card.id);
    const isAdditive = e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey;
    if (isAdditive) {
      onSelect(card.id, true);
      return;
    }
    onOpenDetail(card.id);
  };

  const renderInterior = () => {
    const padX = 16;
    const innerWidth = Math.max(80, card.width - padX * 2);

    switch (card.type) {
      case 'image': {
        const framePad = 6;
        const imgTop = IMAGE_HEADER_HEIGHT + 4;
        const imgWidth = Math.max(60, card.width - framePad * 2);
        const imgHeight = Math.max(60, card.height - imgTop - framePad);
        const coverCrop =
          loadedImg && imageStatus === 'loaded'
            ? computeCoverCrop(loadedImg.naturalWidth, loadedImg.naturalHeight, imgWidth, imgHeight)
            : undefined;
        const caption = card.imageCaption?.trim();

        return (
          <>
            <Rect
              x={framePad}
              y={imgTop}
              width={imgWidth}
              height={imgHeight}
              cornerRadius={4}
              fill="#0E1117"
              stroke={palette.border}
              strokeWidth={0.8}
              listening={false}
            />
            {loadedImg && imageStatus === 'loaded' ? (
              <Group
                listening={false}
                clipFunc={(ctx) => {
                  ctx.beginPath();
                  ctx.roundRect(framePad, imgTop, imgWidth, imgHeight, 4);
                  ctx.closePath();
                }}
              >
                <KonvaImage
                  image={loadedImg}
                  x={framePad}
                  y={imgTop}
                  width={imgWidth}
                  height={imgHeight}
                  crop={coverCrop}
                />
                {caption && (
                  <>
                    <Rect
                      x={framePad}
                      y={imgTop + imgHeight - 24}
                      width={imgWidth}
                      height={24}
                      fill="rgba(15, 17, 23, 0.68)"
                    />
                    <Text
                      x={framePad + 8}
                      y={imgTop + imgHeight - 17}
                      width={imgWidth - 16}
                      text={caption}
                      fontSize={10}
                      fontStyle="500"
                      fill="#F5F5F4"
                      fontFamily="Inter, Segoe UI, system-ui, sans-serif"
                      ellipsis
                      wrap="none"
                    />
                  </>
                )}
              </Group>
            ) : (
              <Text
                x={framePad + 12}
                y={imgTop + imgHeight / 2 - 12}
                width={imgWidth - 24}
                align="center"
                text={
                  imageStatus === 'error'
                    ? 'Image unavailable — click to update URL'
                    : imageStatus === 'loading'
                      ? 'Loading image...'
                      : 'Click to attach an image'
                }
                fontSize={11}
                fill="#9CA3AF"
                fontFamily="Inter, Segoe UI, system-ui, sans-serif"
                listening={false}
              />
            )}
          </>
        );
      }

      case 'todolist': {
        const items = card.todoItems ?? [];
        const doneCount = items.filter((item) => item.done).length;
        const maxVisible = Math.max(1, Math.floor((card.height - 88) / 24));
        const visibleItems = items.slice(0, maxVisible);

        return (
          <>
            <Text
              x={card.width - 78}
              y={32}
              width={54}
              align="right"
              text={`${doneCount}/${items.length}`}
              fontSize={10}
              fontStyle="700"
              fill={palette.accent}
              fontFamily="ui-monospace, Consolas, monospace"
              listening={false}
            />
            {visibleItems.length === 0 ? (
              <Text
                x={padX}
                y={64}
                width={innerWidth}
                text="No tasks yet — click card to add items."
                fontSize={11}
                fill={palette.textSecondary}
                listening={false}
              />
            ) : (
              visibleItems.map((item, idx) => {
                const rowY = 64 + idx * 24;
                return (
                  <Group
                    key={item.id}
                    x={padX}
                    y={rowY}
                    onMouseDown={(e) => {
                      e.cancelBubble = true;
                    }}
                    onClick={(e) => {
                      e.cancelBubble = true;
                      onToggleTodoItem(card.id, item.id);
                    }}
                    onTap={(e) => {
                      e.cancelBubble = true;
                      onToggleTodoItem(card.id, item.id);
                    }}
                  >
                    <Rect
                      x={0}
                      y={1}
                      width={14}
                      height={14}
                      cornerRadius={3}
                      fill={item.done ? palette.accent : '#FFFFFF'}
                      stroke={item.done ? palette.accent : palette.border}
                      strokeWidth={1.3}
                    />
                    {item.done && (
                      <Line
                        points={[3.2, 8.2, 6, 11, 11, 4.8]}
                        stroke="#FFFFFF"
                        strokeWidth={1.7}
                        lineCap="round"
                        lineJoin="round"
                        listening={false}
                      />
                    )}
                    <Text
                      x={22}
                      y={1}
                      width={innerWidth - 24}
                      text={item.text}
                      fontSize={11.5}
                      textDecoration={item.done ? 'line-through' : ''}
                      fill={item.done ? palette.textSecondary : palette.textPrimary}
                      opacity={item.done ? 0.7 : 1}
                      fontFamily="Inter, Segoe UI, system-ui, sans-serif"
                      ellipsis
                      wrap="none"
                      listening={false}
                    />
                  </Group>
                );
              })
            )}
            {items.length > maxVisible && (
              <Text
                x={padX}
                y={card.height - 22}
                width={innerWidth}
                text={`+${items.length - maxVisible} more tasks...`}
                fontSize={10}
                fill={palette.textSecondary}
                listening={false}
              />
            )}
          </>
        );
      }

      case 'code': {
        const codeHeight = Math.max(54, card.height - 78);
        return (
          <>
            <Rect
              x={card.width - 88}
              y={28}
              width={62}
              height={18}
              cornerRadius={4}
              fill={palette.tagBg}
              listening={false}
            />
            <Text
              x={card.width - 88}
              y={32}
              width={62}
              align="center"
              text={card.codeLanguage || 'Code'}
              fontSize={9.5}
              fontStyle="600"
              fill={palette.tagText}
              fontFamily="ui-monospace, Consolas, monospace"
              ellipsis
              wrap="none"
              listening={false}
            />
            <Rect
              x={padX - 4}
              y={60}
              width={innerWidth + 8}
              height={codeHeight}
              cornerRadius={5}
              fill="#14171D"
              stroke="#2C323D"
              strokeWidth={1}
              listening={false}
            />
            <Text
              x={padX + 4}
              y={68}
              width={innerWidth - 8}
              height={codeHeight - 14}
              text={card.content.trim() ? card.content : typeMeta.contentPlaceholder}
              fontSize={10.5}
              lineHeight={1.45}
              fill="#E7E5E4"
              opacity={card.content.trim() ? 1 : 0.45}
              fontFamily="ui-monospace, SFMono-Regular, Consolas, monospace"
              ellipsis
              listening={false}
            />
          </>
        );
      }

      case 'doc':
      default: {
        const hasAttachment = Boolean(card.documentName?.trim());
        const bodyTop = hasAttachment ? 106 : 64;
        const bodyHeight = Math.max(34, card.height - bodyTop - 16);
        return (
          <>
            {hasAttachment ? (
              <>
                <Path
                  data={`M ${card.width - 20} 0 L ${card.width} 20 L ${card.width - 20} 20 Z`}
                  fill={palette.border}
                  opacity={0.75}
                  listening={false}
                />
                <Rect
                  x={padX}
                  y={60}
                  width={innerWidth}
                  height={38}
                  cornerRadius={5}
                  fill={palette.headerBg}
                  stroke={palette.border}
                  strokeWidth={1}
                  listening={false}
                />
                <Text
                  x={padX + 10}
                  y={66}
                  width={innerWidth - 20}
                  text={card.documentName ?? ''}
                  fontSize={11}
                  fontStyle="600"
                  fill={palette.textPrimary}
                  fontFamily="Inter, Segoe UI, system-ui, sans-serif"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
                <Text
                  x={padX + 10}
                  y={82}
                  width={innerWidth - 20}
                  text={`${card.documentFormat || 'DOC'}${card.documentSize ? ` · ${card.documentSize}` : ''}`}
                  fontSize={9.5}
                  fill={palette.textSecondary}
                  fontFamily="ui-monospace, Consolas, monospace"
                  ellipsis
                  wrap="none"
                  listening={false}
                />
              </>
            ) : (
              <Line
                points={[
                  padX,
                  STANDARD_HEADER_HEIGHT + 2,
                  card.width - padX,
                  STANDARD_HEADER_HEIGHT + 2,
                ]}
                stroke={palette.border}
                strokeWidth={1}
                listening={false}
              />
            )}
            <Text
              x={padX}
              y={bodyTop}
              width={innerWidth}
              height={bodyHeight}
              text={card.content.trim() ? card.content : typeMeta.contentPlaceholder}
              fontSize={11.5}
              lineHeight={1.52}
              fill={palette.textSecondary}
              opacity={card.content.trim() ? 1 : 0.48}
              fontStyle={card.content.trim() ? 'normal' : 'italic'}
              fontFamily="Inter, Segoe UI, system-ui, sans-serif"
              ellipsis
              listening={false}
            />
          </>
        );
      }
    }
  };

  return (
    <Group
      ref={groupRef}
      x={card.x}
      y={card.y}
      draggable={false}
      opacity={isDimmedBySearch ? 0.35 : 1}
      onDragStart={(e) => {
        e.cancelBubble = true;
        if (isImageCard) onImageHoverEnd?.(card.id);
        onDragStartCard(card.id);
      }}
      onDragMove={(e) => {
        e.cancelBubble = true;
        onDragMoveCard(card.id, e.target.x(), e.target.y());
      }}
      onDragEnd={(e) => {
        e.cancelBubble = true;
        e.target.draggable(false);
        onDragEndCard(card.id, e.target.x(), e.target.y());
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={(e) => {
        setIsHovered(false);
        if (isImageCard) onImageHoverEnd?.(card.id);
        const stage = e.target.getStage();
        if (stage) stage.container().style.cursor = 'default';
      }}
    >
      {/* Selection / Connect Target Halo */}
      {(isSelected || isConnectTarget || isConnectSource) && (
        <Rect
          x={-4}
          y={-4}
          width={card.width + 8}
          height={card.height + 8}
          cornerRadius={10}
          stroke={isConnectTarget ? '#EF4444' : '#B91C1C'}
          strokeWidth={1.5}
          dash={isConnectTarget ? [5, 3] : undefined}
          fill={isConnectTarget ? 'rgba(239, 68, 68, 0.08)' : 'rgba(185, 28, 28, 0.05)'}
          listening={false}
        />
      )}

      {/* Main Paper Card Shell */}
      <Rect
        width={card.width}
        height={card.height}
        cornerRadius={6}
        fill={cardSurface}
        stroke={borderColor}
        strokeWidth={borderWidth}
        shadowEnabled={showShadows}
        shadowColor="rgba(28, 25, 23, 0.24)"
        shadowBlur={isSelected ? 18 : isHovered ? 14 : 10}
        shadowOffsetX={0}
        shadowOffsetY={isSelected ? 6 : 4}
        listening={false}
      />

      {/* Interactive HEADER Region — Hold & Drag to Move Note */}
      <Group
        onMouseDown={handleHeaderMouseDown}
        onClick={handleHeaderClick}
        onTap={(e) => {
          e.cancelBubble = true;
          onSelect(card.id, false);
        }}
        onMouseEnter={(e) => {
          if (isImageCard) onImageHoverEnd?.(card.id);
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'grab';
        }}
      >
        <Rect
          x={1}
          y={1}
          width={card.width - 2}
          height={headerHeight}
          cornerRadius={[5, 5, 0, 0]}
          fill={headerSurface}
          opacity={0.82}
        />

        {isImageCard ? (
          <Text
            x={10}
            y={9}
            width={Math.max(40, card.width / 2 - 22)}
            text={card.title.trim() ? card.title : typeMeta.titlePlaceholder}
            fontSize={11.5}
            fontStyle={card.title.trim() ? '700' : 'italic'}
            fill={palette.textPrimary}
            opacity={card.title.trim() ? 1 : 0.5}
            fontFamily="Inter, Segoe UI, system-ui, sans-serif"
            ellipsis
            wrap="none"
            listening={false}
          />
        ) : (
          <>
            <Text
              x={16}
              y={11}
              text={typeMeta.shortLabel.toUpperCase()}
              fontSize={9}
              fontStyle="700"
              letterSpacing={0.8}
              fill={palette.accent}
              fontFamily="Inter, Segoe UI, system-ui, sans-serif"
              listening={false}
            />
            <Text
              x={16}
              y={28}
              width={card.width - (card.type === 'code' || card.type === 'todolist' ? 98 : 42)}
              text={card.title.trim() ? card.title : typeMeta.titlePlaceholder}
              fontSize={13.5}
              fontStyle={card.title.trim() ? '700' : 'italic'}
              fill={palette.textPrimary}
              opacity={card.title.trim() ? 1 : 0.5}
              fontFamily="Inter, Segoe UI, system-ui, sans-serif"
              ellipsis
              wrap="none"
              listening={false}
            />
          </>
        )}

        {/* Subtle 6-dot drag grip cue */}
        <Group
          x={card.width - 18}
          y={isImageCard ? 10 : 24}
          opacity={isHovered || isSelected ? 0.65 : 0.3}
          listening={false}
        >
          <Circle x={0} y={0} radius={1.1} fill={palette.textSecondary} />
          <Circle x={4.2} y={0} radius={1.1} fill={palette.textSecondary} />
          <Circle x={0} y={4.2} radius={1.1} fill={palette.textSecondary} />
          <Circle x={4.2} y={4.2} radius={1.1} fill={palette.textSecondary} />
          <Circle x={0} y={8.4} radius={1.1} fill={palette.textSecondary} />
          <Circle x={4.2} y={8.4} radius={1.1} fill={palette.textSecondary} />
        </Group>
      </Group>

      {/* Interactive BODY Region — 1 Click to Open Note Details & Edit */}
      <Rect
        x={1}
        y={headerHeight + 1}
        width={card.width - 2}
        height={Math.max(10, card.height - headerHeight - 2)}
        cornerRadius={[0, 0, 5, 5]}
        fill="transparent"
        onMouseDown={handleBodyMouseDown}
        onClick={handleBodyClick}
        onTap={(e) => {
          e.cancelBubble = true;
          onOpenDetail(card.id);
        }}
        onMouseEnter={(e) => {
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'pointer';
          if (isImageCard) {
            onImageHoverMove?.(card.id, e.evt.clientX, e.evt.clientY);
          }
        }}
        onMouseMove={(e) => {
          if (isImageCard) {
            onImageHoverMove?.(card.id, e.evt.clientX, e.evt.clientY);
          }
        }}
        onMouseLeave={() => {
          if (isImageCard) {
            onImageHoverEnd?.(card.id);
          }
        }}
      />

      {/* Card Type Specific Content */}
      {renderInterior()}

      {/* Physical Pushpin at Top-Center (drag directly to connect cards) */}
      <Group
        x={pinX}
        y={pinY}
        onMouseDown={(e) => {
          e.cancelBubble = true;
          if (isImageCard) onImageHoverEnd?.(card.id);
          onStartConnectDrag(card.id, e.evt);
        }}
        onMouseEnter={(e) => {
          setPinHovered(true);
          if (isImageCard) onImageHoverEnd?.(card.id);
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'crosshair';
        }}
        onMouseLeave={(e) => {
          setPinHovered(false);
          const stage = e.target.getStage();
          if (stage) stage.container().style.cursor = 'grab';
        }}
      >
        {(pinHovered || isConnectTarget) && (
          <Circle
            radius={11}
            fill="rgba(185, 28, 28, 0.16)"
            stroke="#B91C1C"
            strokeWidth={1.2}
          />
        )}
        <Circle x={1.5} y={2.5} radius={5.5} fill="rgba(28, 25, 23, 0.28)" listening={false} />
        <Circle radius={5.5} fill={palette.pinHead} stroke="#FFFDF8" strokeWidth={1.3} />
        <Circle x={-1.8} y={-1.8} radius={1.6} fill={palette.pinHighlight} listening={false} />
      </Group>

      {/* Bottom-Right Resize Grip (Visible on hover or selection) */}
      {(isSelected || isHovered) && (
        <Group
          x={card.width - 14}
          y={card.height - 14}
          draggable
          dragBoundFunc={(pos) => pos}
          onMouseDown={(e) => {
            e.cancelBubble = true;
            if (isImageCard) onImageHoverEnd?.(card.id);
          }}
          onClick={(e) => {
            e.cancelBubble = true;
          }}
          onDragStart={(e) => {
            e.cancelBubble = true;
            onResizeStart();
          }}
          onDragMove={(e) => {
            e.cancelBubble = true;
            const handleNode = e.target;
            const nextWidth = Math.max(MIN_CARD_WIDTH, handleNode.x() + 14);
            const nextHeight = Math.max(MIN_CARD_HEIGHT, handleNode.y() + 14);
            handleNode.position({ x: nextWidth - 14, y: nextHeight - 14 });
            onResizeCard(card.id, nextWidth, nextHeight);
          }}
          onDragEnd={(e) => {
            e.cancelBubble = true;
          }}
          onMouseEnter={(e) => {
            if (isImageCard) onImageHoverEnd?.(card.id);
            const stage = e.target.getStage();
            if (stage) stage.container().style.cursor = 'nwse-resize';
          }}
          onMouseLeave={(e) => {
            const stage = e.target.getStage();
            if (stage) stage.container().style.cursor = 'default';
          }}
        >
          <Rect
            x={-2}
            y={-2}
            width={16}
            height={16}
            cornerRadius={3}
            fill="rgba(185, 28, 28, 0.14)"
          />
          <Line points={[3, 11, 11, 3]} stroke="#B91C1C" strokeWidth={1.5} lineCap="round" />
          <Line points={[7, 11, 11, 7]} stroke="#B91C1C" strokeWidth={1.5} lineCap="round" />
        </Group>
      )}
    </Group>
  );
});
