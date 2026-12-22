export type Child = Node | string | null;

/** An element with a class and children. Text only ever goes in as text nodes: server strings are never parsed as markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...children.filter((c): c is Node | string => c !== null));
  return el;
}
export const fill = (el: HTMLElement, ...children: Child[]) => el.replaceChildren(...children.filter((c): c is Node | string => c !== null));

export function button(cls: string, onPress: () => void, ...children: Child[]): HTMLButtonElement {
  const b = h('button', cls, ...children);
  b.type = 'button';
  b.addEventListener('click', onPress);
  return b;
}
