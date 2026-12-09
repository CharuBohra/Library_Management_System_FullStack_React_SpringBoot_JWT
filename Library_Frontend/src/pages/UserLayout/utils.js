export const isActive = (item, location) => {
  if (item.exact) {
    return location?.pathname === item.path;
  }
  return location?.pathname.startsWith(item.path);
};
