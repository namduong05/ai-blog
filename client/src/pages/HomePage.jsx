import postStore from "../store/postStore";
import categoryStore from "../store/categoryStore";
import { useState, useEffect } from "react";
import { useDebounce } from "../hooks/useDebounce";
import { useSlowRequest } from "../hooks/useSlowRequest";
import { ArrowDown } from "lucide-react";
import PostCollection, { PostFilters } from "../components/common/PostCollection";

const HomePage = () => {
  const posts = postStore((state) => state.posts);
  const getPosts = postStore((state) => state.getPosts);
  const loading = postStore((state) => state.loading);
  const error = postStore((state) => state.error);

  const categories = categoryStore((state) => state.options);
  const getAllCategories = categoryStore((state) => state.getAllCategories);

  const [search, setSearch] = useState("");
  const [searchByCategory, setSearchByCategory] = useState("");
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [reload, setReload] = useState(0);
  const [sort, setSort] = useState("latest");

  useEffect(() => {
    const controller = new AbortController();
    getAllCategories(controller.signal).catch((error) => {
      if (!controller.signal.aborted) console.error("Không tải được danh mục:", error.code);
    });
    return () => controller.abort();
  }, [getAllCategories]);

  const debouncedSearch = useDebounce(search, 500);
  const pending = loading || search !== debouncedSearch;
  const { slow, track } = useSlowRequest();

  useEffect(() => {
    if (search !== debouncedSearch) return;

    const controller = new AbortController();
    const fetchData = async () => {
      try {
        const response = await track(() => getPosts(
          page,
          debouncedSearch,
          searchByCategory,
          controller.signal,
          sort,
        ), controller.signal);
        if (controller.signal.aborted) return;
        const pages = response.data.totalPages;
        setResult({ page, totalPages: pages, filtered: Boolean(debouncedSearch || searchByCategory), popular: sort === "popular" });
        if (page > Math.max(1, pages)) setPage(Math.max(1, pages));
      } catch {
        // The store exposes request errors for the retry control below.
      }
    };
    fetchData();
    return () => controller.abort();
  }, [getPosts, page, search, debouncedSearch, searchByCategory, reload, sort, track]);

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <h1 className="max-w-[14ch] font-editorial text-[clamp(2.3rem,5vw,4.1rem)] leading-[1.1] font-semibold tracking-[-0.05em]">
            Mỗi bài viết, một góc nhìn.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-7 text-muted sm:text-base">
            Khám phá những câu chuyện về công nghệ, du lịch, ẩm thực và đời sống.
          </p>
          <a href="#bai-viet" className="button-primary mt-6">
            Khám phá bài viết <ArrowDown size={16} aria-hidden="true" />
          </a>
        </div>
        <img className="hero-image" src="/editorial-hero.jpg" width="1200" height="800" fetchPriority="high"
          alt="" />
      </section>
      <section id="bai-viet" className="mt-9 sm:mt-12" aria-labelledby="heading-posts">
        <h2 id="heading-posts" className="section-title mb-4 sm:mb-5">Khám phá bài viết</h2>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Sắp xếp bài viết">
          {[["latest", "Mới nhất"], ["popular", "Phổ biến"]].map(([value, label]) => (
            <button type="button" key={value} aria-pressed={sort === value}
              className={sort === value ? "button-primary" : "button-secondary"}
              onClick={() => { setSort(value); setPage(1); }}>{label}</button>
          ))}
        </div>
        <PostFilters
          search={search} category={searchByCategory} categories={categories} pending={pending}
          onSearch={(value) => { setSearch(value); setPage(1); }}
          onCategory={(value) => { setSearchByCategory(value); setPage(1); }}
        />
        <PostCollection
          posts={posts} pending={pending} slow={slow} error={error}
          onRetry={() => setReload((value) => value + 1)} result={result} onPage={setPage}
        />
      </section>
    </>
  );
};

export default HomePage;
