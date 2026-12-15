import {
  closestCenter,
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { useEffect, useMemo, useRef } from "react"

import {
  orderStarredGroups,
  starKey,
  starUrl,
  type StarredGroup
} from "~lib/starring"
import type { Settings, StarredItem } from "~lib/types"

import { Avatar, Icon, ToolIcon } from "./ExplorerArt"

function SortableStarRow({
  item,
  instanceUrl,
  disabled,
  selectedKey,
  onOpenItem,
  onToggleStar
}: {
  item: StarredItem
  instanceUrl: string
  disabled: boolean
  selectedKey: string | null
  onOpenItem: (e: React.MouseEvent | null, item: StarredItem) => void
  onToggleStar: (item: StarredItem) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: starKey(item),
    disabled
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined
  }
  return (
    <div
      ref={setNodeRef}
      style={style}
      className="starred-row"
      {...attributes}
      {...listeners}>
      <a
        className={`recent-item ${selectedKey === starKey(item) ? "is-selected" : ""}`}
        data-nav-key={starKey(item)}
        href={starUrl(item, instanceUrl)}
        draggable={false}
        onDragStart={(e) => e.preventDefault()}
        onClick={(e) => onOpenItem(e, item)}>
        <span className="recent-icon">
          {item.type === "tool" ? (
            <ToolIcon id={item.itemId} />
          ) : (
            <Icon name={item.type} size={16} />
          )}
        </span>
        <span className="recent-name">{item.itemName}</span>
      </a>
      <button
        className="star-btn is-starred"
        onClick={() => onToggleStar(item)}
        title="Unstar">
        <Icon name="star" size={16} />
      </button>
    </div>
  )
}

function SortableStarGroup({
  group,
  disabled,
  children
}: {
  group: StarredGroup
  disabled: boolean
  children: React.ReactNode
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({
    id: `group-${group.projectId}`,
    disabled
  })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 10 : undefined
  }
  return (
    <div ref={setNodeRef} style={style}>
      <div
        className="section-header starred-group-header"
        {...attributes}
        {...listeners}>
        <Avatar id={group.projectId} name={group.projectName} />
        {group.projectName}
      </div>
      {children}
    </div>
  )
}

export function StarredTab({
  settings,
  search,
  onSearchChange,
  isStarred,
  selectedKey,
  onOpenItem,
  onToggleStar,
  onReorderItems,
  onReorderGroups
}: {
  settings: Settings
  search: string
  onSearchChange: (v: string) => void
  isStarred: (item: StarredItem) => boolean
  selectedKey: string | null
  onOpenItem: (e: React.MouseEvent | null, item: StarredItem) => void
  onToggleStar: (item: StarredItem) => void
  onReorderItems: (projectId: number, fromKey: string, toKey: string) => void
  onReorderGroups: (orderedProjectIds: number[]) => void
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } })
  )

  const suppressNextClick = useRef(false)

  useEffect(() => {
    const onClickCapture = (e: MouseEvent) => {
      if (suppressNextClick.current) {
        suppressNextClick.current = false
        e.preventDefault()
        e.stopPropagation()
      }
    }
    const onPointerDownCapture = () => {
      suppressNextClick.current = false
    }
    window.addEventListener("click", onClickCapture, true)
    window.addEventListener("pointerdown", onPointerDownCapture, true)
    return () => {
      window.removeEventListener("click", onClickCapture, true)
      window.removeEventListener("pointerdown", onPointerDownCapture, true)
    }
  }, [])

  const groups = useMemo(
    () =>
      orderStarredGroups(settings.starredItems, settings.starredProjectOrder),
    [settings.starredItems, settings.starredProjectOrder]
  )

  const q = search.trim().toLowerCase()
  const searching = q.length > 0
  const filtered = useMemo(() => {
    if (!searching) return groups
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (it) =>
            it.itemName.toLowerCase().includes(q) ||
            it.projectName.toLowerCase().includes(q)
        )
      }))
      .filter((g) => g.items.length > 0)
  }, [groups, q, searching])

  function handleGroupDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const ids = groups.map((g) => g.projectId)
    const from = ids.indexOf(Number(String(active.id).replace("group-", "")))
    const to = ids.indexOf(Number(String(over.id).replace("group-", "")))
    if (from === -1 || to === -1) return
    const next = [...ids]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    onReorderGroups(next)
  }

  if (settings.starredItems.length === 0) {
    return (
      <div className="no-results">
        Nothing starred yet. Hover any project, tool, dashboard or insight and
        press ☆.
      </div>
    )
  }

  return (
    <>
      <div className="search">
        <Icon name="search" size={17} />
        <input
          type="text"
          placeholder="Search starred..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          autoFocus
        />
      </div>
      {filtered.length === 0 ? (
        <div className="no-results">No matches found</div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={() => {
            suppressNextClick.current = true
          }}
          onDragEnd={handleGroupDragEnd}>
          <SortableContext
            items={filtered.map((g) => `group-${g.projectId}`)}
            strategy={verticalListSortingStrategy}>
            {filtered.map((group) => (
              <SortableStarGroup
                key={group.projectId}
                group={group}
                disabled={searching}>
                <div className="recents">
                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragStart={() => {
                      suppressNextClick.current = true
                    }}
                    onDragEnd={(e: DragEndEvent) => {
                      const { active, over } = e
                      if (over && active.id !== over.id) {
                        onReorderItems(
                          group.projectId,
                          String(active.id),
                          String(over.id)
                        )
                      }
                    }}>
                    <SortableContext
                      items={group.items.map(starKey)}
                      strategy={verticalListSortingStrategy}>
                      {group.items.map((item) => (
                        <SortableStarRow
                          key={starKey(item)}
                          item={item}
                          instanceUrl={settings.instanceUrl}
                          disabled={searching}
                          selectedKey={selectedKey}
                          onOpenItem={onOpenItem}
                          onToggleStar={onToggleStar}
                        />
                      ))}
                    </SortableContext>
                  </DndContext>
                </div>
              </SortableStarGroup>
            ))}
          </SortableContext>
        </DndContext>
      )}
    </>
  )
}
