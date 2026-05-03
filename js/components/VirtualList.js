import { html } from 'htm/preact';
import { useState, useEffect, useRef, useCallback, useMemo } from 'preact/hooks';

const DEFAULT_ITEM_SIZE = 80;
const OVERSCAN = 5;

export function VirtualList({
  items = [],
  itemSize: estimateItemSize = DEFAULT_ITEM_SIZE,
  renderItem,
  height = 400,
  className = '',
  onScroll,
  overscan = OVERSCAN,
  getItemKey,
}) {
  const containerRef = useRef(null);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollHeight, setScrollHeight] = useState(0);

  const measuredSizes = useRef(new Map());
  const totalMeasuredHeight = useRef(0);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
    if (scrollHeight !== e.target.scrollHeight) {
      setScrollHeight(e.target.scrollHeight);
    }
    onScroll?.(e);
  }, [onScroll, scrollHeight]);

  const getItemSize = useCallback((index) => {
    return measuredSizes.current.get(index) || estimateItemSize;
  }, [estimateItemSize]);

  const getOffsetForIndex = useCallback((index) => {
    let offset = 0;
    for (let i = 0; i < index; i++) {
      offset += getItemSize(i);
    }
    return offset;
  }, [getItemSize]);

  const getIndexForOffset = useCallback((offset) => {
    let currentOffset = 0;
    
    for (let i = 0; i < items.length; i++) {
      const size = getItemSize(i);
      if (currentOffset + size > offset) {
        return i;
      }
      currentOffset += size;
    }
    
    return items.length - 1;
  }, [items.length, getItemSize]);

  const { visibleStartIndex, visibleEndIndex, totalHeight, offsetY } = useMemo(() => {
    let totalHeightCalc = 0;
    
    for (let i = 0; i < items.length; i++) {
      totalHeightCalc += getItemSize(i);
    }

    const startIndex = Math.max(0, getIndexForOffset(scrollTop) - overscan);
    const endIndex = Math.min(
      items.length - 1,
      getIndexForOffset(scrollTop + height) + overscan
    );

    const offset = getOffsetForIndex(startIndex);

    return {
      visibleStartIndex: startIndex,
      visibleEndIndex: endIndex,
      totalHeight: Math.max(totalHeightCalc, height),
      offsetY: offset,
    };
  }, [items.length, scrollTop, height, overscan, getItemSize, getIndexForOffset, getOffsetForIndex]);

  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        if (entry.contentRect.height > 0) {
          break;
        }
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const measureItem = useCallback((index, element) => {
    if (!element) return;

    const height = element.offsetHeight;
    const previousSize = measuredSizes.current.get(index);

    if (previousSize === undefined || Math.abs(previousSize - height) > 1) {
      measuredSizes.current.set(index, height);
      
      const newTotal = Array.from(measuredSizes.current.values()).reduce((sum, h) => sum + h, 0);
      
      if (Math.abs(newTotal - totalMeasuredHeight.current) > 10) {
        totalMeasuredHeight.current = newTotal;
        
        requestAnimationFrame(() => {
          setScrollTop(prev => prev);
        });
      }
    }
  }, []);

  const scrollToIndex = useCallback((index, behavior = 'smooth') => {
    if (!containerRef.current) return;

    const offset = getOffsetForIndex(index);
    containerRef.current.scrollTo({
      top: offset,
      behavior,
    });
  }, [getOffsetForIndex]);

  const scrollToTop = useCallback((behavior = 'smooth') => {
    if (!containerRef.current) return;
    containerRef.current.scrollTo({ top: 0, behavior });
  }, []);

  if (items.length === 0) {
    return html`
      <div class=${`relative overflow-hidden ${className}`} style=${{ height }}>
        <div class="flex items-center justify-center h-full text-gray-500 text-sm">
          暂无数据
        </div>
      </div>
    `;
  }

  const visibleItems = [];
  
  for (let i = visibleStartIndex; i <= visibleEndIndex; i++) {
    const item = items[i];
    const itemKey = getItemKey ? getItemKey(item, i) : i;
    const itemSize = getItemSize(i);
    const topOffset = getOffsetForIndex(i) - offsetY;

    visibleItems.push(html`
      <div
        key=${itemKey}
        data-index=${i}
        ref=${(el) => measureItem(i, el)}
        style=${{
          position: 'absolute',
          top: `${topOffset}px`,
          left: 0,
          width: '100%',
          height: `${itemSize}px`,
        }}
      >
        ${renderItem(item, i)}
      </div>
    `);
  }

  return html`
    <div
      ref=${containerRef}
      class=${`relative overflow-y-auto overflow-x-hidden ${className}`}
      style=${{ height }}
      onScroll=${handleScroll}
      role="list"
      aria-label="虚拟列表"
    >
      <div style=${{ height: `${totalHeight}px`, position: 'relative' }}>
        ${visibleItems}
      </div>
    </div>
  `;
}

export function useVirtualList(options = {}) {
  const [scrollTop, setScrollTop] = useState(0);
  const containerRef = useRef(null);

  const handleScroll = useCallback((e) => {
    setScrollTop(e.target.scrollTop);
  }, []);

  const scrollToItem = useCallback((index, behavior = 'smooth') => {
    if (!containerRef.current) return;

    const children = containerRef.current.children[0]?.children;
    if (!children || !children[index]) return;

    children[index].scrollIntoView({
      behavior,
      block: 'start',
    });
  }, []);

  const scrollToTop = useCallback((behavior = 'smooth') => {
    if (!containerRef.current) return;
    containerRef.current.scrollTo({ top: 0, behavior });
  }, []);

  return {
    scrollTop,
    containerRef,
    handleScroll,
    scrollToItem,
    scrollToTop,
  };
}

export default VirtualList;
