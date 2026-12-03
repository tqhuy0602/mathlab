// Focus the dialog itself so its close button's tooltip doesn't intercept the first Escape.
export function focusDialogContent(event: Event) {
  if (event.currentTarget instanceof HTMLElement) {
    event.preventDefault();
    event.currentTarget.focus();
  }
}
