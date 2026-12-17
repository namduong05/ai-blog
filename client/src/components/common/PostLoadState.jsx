import { Link } from "react-router";
import Skeleton from "./Skeleton";

const PostLoadState = ({ error, missing, retry }) => {
  if (!error) return <Skeleton />;

  return (
    <div className="mx-auto max-w-xl p-6">
      <p role="alert" className="mb-4">{error}</p>
      <div className="flex items-center gap-4">
        {!missing && (
          <button type="button" onClick={retry} className="rounded bg-[#884413] px-3 py-2 text-white">
            Thử lại
          </button>
        )}
        <Link to="/posts" className="underline">Về danh sách bài viết</Link>
      </div>
    </div>
  );
};

export default PostLoadState;
