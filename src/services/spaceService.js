import api from "./api";

const normalizeSpace = (space) => ({
  ...space,
  id: space._id || space.id,
  createdAt: space.createdAt ? new Date(space.createdAt).toLocaleDateString() : "",
  messages: (space.messages || []).map((msg) => ({
    ...msg,
    id: msg._id || msg.id,
  })),
});

export const getSpaces = async () => {
  const { data } = await api.get("/spaces");
  return (data.spaces || []).map(normalizeSpace);
};

export const saveToSpace = async ({ title, content, sourceTitle = "" }) => {
  const { data } = await api.post("/spaces", { title, content, sourceTitle });
  return normalizeSpace(data.space);
};

export const deleteSpace = async (id) => {
  await api.delete(`/spaces/${id}`);
};

export const deleteSpaceMessage = async (spaceId, messageId) => {
  const { data } = await api.delete(`/spaces/${spaceId}/messages/${messageId}`);
  return {
    deletedSpace: Boolean(data.deletedSpace),
    space: data.space ? normalizeSpace(data.space) : null,
  };
};
