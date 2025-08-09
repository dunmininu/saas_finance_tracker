// Fallback error page for Next.js pages router to stabilize prerendering
// while the App Router is primary.
import { NextPageContext } from "next";

function ErrorPage({ statusCode }: { statusCode?: number }) {
  return (
    <p>
      {statusCode
        ? `An error ${statusCode} occurred on server`
        : "An error occurred on client"}
    </p>
  );
}

ErrorPage.getInitialProps = ({ res }: NextPageContext) => {
  const statusCode = res?.statusCode ?? 404;
  return { statusCode };
};

export default ErrorPage;


