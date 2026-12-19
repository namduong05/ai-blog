import { create } from "zustand";
import api from "../api/axios";

async function discardUnusedFile(fileId) {
  if (!fileId) return;
  await api.delete("/file/delete", { data: { fileId } }).catch(() => {});
}

const postStore = create((set) => ({
  posts: [],

  loading: false,
  error: null,

  // Post actions
  getPosts: async (page = 1, q, category, signal, sort) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/post", {
        signal,
        params: {
          page,
          q,
          category,
          sort,
        },
      });
      if (signal?.aborted) return response.data;
      set({
        posts: [...response.data.data.posts],
        loading: false,
      });
      return response.data;
    } catch (error) {
      if (signal?.aborted) throw error;
      set({
        loading: false,
        error: error.response?.data?.message || "Không thể tải danh sách bài viết.",
      });
      throw error;
    }
  },

  getMyPosts: async (page = 1, q, category, signal) => {
    set({ loading: true, error: null });
    try {
      const response = await api.get("/post/my-posts", {
        signal,
        params: {
          page,
          q,
          category,
        },
      });
      if (signal?.aborted) return response.data;
      set({
        posts: [...response.data.data.posts],
        loading: false,
      });
      return response.data;
    } catch (error) {
      if (signal?.aborted) throw error;
      set({
        loading: false,
        error: error.response?.data?.message || "Không thể tải danh sách bài viết.",
      });
      throw error;
    }
  },

  createPost: async (data) => {
    set({ loading: true, error: null });
    let uploadedFileId;
    try {
      const reqPost = {
        title: data.title,
        desc: data.desc,
        category: data.category,
      };
      if (data.file && data.file.length > 0) {
        const formData = new FormData();
        formData.append("image", data.file[0]);
        const responseFile = await api.post("/file/upload", formData);
        uploadedFileId = responseFile.data.fileId;
        reqPost.file = uploadedFileId;
      }

      const responsePost = await api.post("/post", reqPost);

      set((state) => ({
        posts: [...state.posts, responsePost.data.data.newPost],
        loading: false,
      }));
      return responsePost.data;
    } catch (error) {
      await discardUnusedFile(uploadedFileId);
      set({
        loading: false,
        error: error.response?.data?.message || "Không thể tạo bài viết.",
      });
      throw error;
    }
  },

  updatePost: async (id, data, fileId) => {
    set({ loading: true, error: null });
    let uploadedFileId;
    try {
      const reqPost = {
        title: data.title,
        desc: data.desc,
        category: data.category,
      };

      if (data.file && data.file.length > 0) {
        const formData = new FormData();
        formData.append("image", data.file[0]);
        const responseFile = await api.post("/file/upload", formData);
        uploadedFileId = responseFile.data.fileId;
        reqPost.file = uploadedFileId;
      }

      const responsePost = await api.put(`/post/${id}`, reqPost);
      if (uploadedFileId) await discardUnusedFile(fileId);

      set((state) => ({
        posts: state.posts.map((post) =>
          post._id === id ? responsePost.data.data.updatedPost : post,
        ),
        loading: false,
      }));
      return responsePost.data;
    } catch (error) {
      await discardUnusedFile(uploadedFileId);
      set({
        loading: false,
        error: error.response?.data?.message || "Không thể cập nhật bài viết.",
      });
      throw error;
    }
  },

  deletePost: async (id) => {
    set({ loading: true, error: null });
    try {
      const response = await api.delete(`/post/${id}`);

      const fileId = response.data.data?.deletedPost?.file?._id;
      await discardUnusedFile(fileId);
      set((state) => ({
        posts: state.posts.filter((post) => post._id !== id),
        loading: false,
      }));
      return response.data;
    } catch (error) {
      set({
        loading: false,
        error: error.response?.data?.message || "Không thể xóa bài viết.",
      });
      throw error;
    }
  },
}));

export default postStore;
