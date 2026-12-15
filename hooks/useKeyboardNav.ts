import { useEffect, useRef, useState } from "react"

export interface NavRow {
  key: string
  open: () => void
}

export function useKeyboardNav({
  rows,
  searching,
  onTabLeft,
  onTabRight
}: {
  rows: NavRow[]
  searching: boolean
  onTabLeft: () => void
  onTabRight: () => void
}): string | null {
  const [index, setIndex] = useState(-1)
  const indexRef = useRef(index)
  indexRef.current = index

  // Auto-select the first row while searching; clear selection when the list changes
  const rowsKey = rows.map((r) => r.key).join("|")
  useEffect(() => {
    setIndex(searching && rows.length > 0 ? 0 : -1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowsKey, searching])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.isComposing) return
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        if (rows.length === 0) return
        e.preventDefault()
        const delta = e.key === "ArrowDown" ? 1 : -1
        setIndex((prev) => {
          if (prev === -1) return delta === 1 ? 0 : rows.length - 1
          return (prev + delta + rows.length) % rows.length
        })
      } else if (e.key === "Enter") {
        const i = indexRef.current
        if (i >= 0 && i < rows.length) {
          e.preventDefault()
          rows[i].open()
        }
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const el = document.activeElement as HTMLInputElement | null
        if (el?.tagName === "INPUT" && el.value !== "") return
        e.preventDefault()
        if (e.key === "ArrowLeft") onTabLeft()
        else onTabRight()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [rows, onTabLeft, onTabRight])

  const selectedKey = index >= 0 && index < rows.length ? rows[index].key : null

  useEffect(() => {
    if (!selectedKey) return
    const safe = selectedKey.replace(/\\/g, "\\\\").replace(/"/g, '\\"')
    document
      .querySelector(`[data-nav-key="${safe}"]`)
      ?.scrollIntoView({ block: "nearest" })
  }, [selectedKey])

  return selectedKey
}
