import { Link } from "react-router";
import postStore from "../../store/postStore";
import categoryStore from "../../store/categoryStore";
import { useState, useEffect } from "react";
import { useDebounce } from "../../hooks/useDebounce";
import { useSlowRequest } from "../../hooks/useSlowRequest";
import { Plus } from "lucide-react";
import PostCollection, { PostFilters } from "../../components/common/PostCollection";

const PostList = () => {
  const posts = postStore((state) => state.posts);
  const getMyPosts = postStore((state) => state.getMyPosts);
  const loading = postStore((state) => state.loading);
  const error = postStore((state) => state.error);

  const categories = categoryStore((state) => state.options);
  const getAllCategories = categoryStore((state) => state.getAllCategories);

  const [search, setSearch] = useState("");
  const [searchByCategory, setSearchByCategory] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [reload, setReload] = useState(0);

  const debouncedSearch = useDebounce(search, 500);
  const pending = loading || search !== debouncedSearch;
  const { slow, track } = useSlowRequest();

  useEffect(() => {
    const controller = new AbortController();
    getAllCategories(controller.signal).catch((error) => {
      if (!controller.signal.aborted) console.error("Không tải được danh mục:", error.code);
    });
    return () => controller.abort();
  }, [getAllCategories]);

  useEffect(() => {
    if (search !== debouncedSearch) return;

    const controller = new AbortController();
    const fetchData = async () => {
      try {
        const response = await track(() => getMyPosts(
          page,
          debouncedSearch,
          searchByCategory,
          controller.signal,
        ), controller.signal);
        if (controller.signal.aborted) return;
        const pages = response.data.totalPages;
        setResult({ page, totalPages: pages, filtered: Boolean(debouncedSearch || searchByCategory) });
        if (page > Math.max(1, pages)) setPage(Math.max(1, pages));
      } catch {
        // The store exposes request errors for the retry control below.
      }
    };
    fetchData();
    return () => controller.abort();
  }, [getMyPosts, page, search, debouncedSearch, searchByCategory, reload, track]);


  return (
    <section aria-labelledby="my-posts-heading">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 id="my-posts-heading" className="page-title">Bài viết của tôi</h1>
        <Link className="button-primary lg:hidden" to="/posts/new-post"><Plus size={17} aria-hidden="true" /> Bài viết mới</Link>
      </div>
      <PostFilters
        search={search} category={searchByCategory} categories={categories} pending={pending}
        onSearch={(value) => { setSearch(value); setPage(1); }}
        onCategory={(value) => { setSearchByCategory(value); setPage(1); }}
      />
      <PostCollection
        posts={posts} pending={pending} slow={slow} error={error}
        onRetry={() => setReload((value) => value + 1)} result={result} onPage={setPage} mine
      />
    </section>
  );
};

export default PostList;
