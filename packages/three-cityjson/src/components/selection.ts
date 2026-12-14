export type ObjectRef = { layerId: string; objectId: string };

export function toggleSelection(selection: ObjectRef[], ref: ObjectRef) {
  const rest = selection.filter(
    (item) => item.layerId !== ref.layerId || item.objectId !== ref.objectId,
  );
  return rest.length === selection.length ? [...selection, ref] : rest;
}
