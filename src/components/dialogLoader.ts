// next/dynamic keeps these controls out of the initial route. A keyboard
// focus or pointing device can warm the same chunk before activation.
function prepareDialog() {
  void import('./Dialogs').catch(() => undefined)
}
export const warmDialog = { onFocus: prepareDialog, onPointerEnter: prepareDialog }
