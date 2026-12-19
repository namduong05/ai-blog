import { Link } from "react-router";
import Skeleton from "./Skeleton";

const PostLoadState = ({ error, missing, retry, backTo = "/posts", backLabel = "Về danh sách bài viết" }) => {
  if (!error) return <Skeleton />;

  return (
    <div className="surface mx-auto max-w-xl p-6">
      <p role="alert" className="mb-4">{error}</p>
      <div className="flex items-center gap-4">
        {!missing && (
          <button type="button" onClick={retry} className="button-primary">
            Thử lại
          </button>
        )}
        <Link to={backTo} className="button-secondary">{backLabel}</Link>
      </div>
    </div>
  );
};

export default PostLoadState;
