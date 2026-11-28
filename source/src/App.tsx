import { useEffect } from "react";
import { Footer, Header, SafetyStrip } from "./components/Chrome";
import { SampleBanner } from "./components/ui";
import { DATA } from "./lib/data";
import { usePrefs } from "./lib/prefs";
import { useRouter } from "./lib/router";
import Check from "./pages/Check";
import { About, Feedback, Guide, Methods, NotFound } from "./pages/Info";
import { DrugPage, Library } from "./pages/Library";

export default function App() {
  const { route } = useRouter();
  const { t } = usePrefs();
  const usesData = route.page === "check" || route.page === "library" || route.page === "drug";

  useEffect(() => {
    const name = route.page === "drug" ? DATA.byId[route.param ?? ""]?.generic ?? t.notFoundTitle : route.page === "notfound" ? t.notFoundTitle : t.nav[route.page];
    document.title = `${name} · ${t.brand} (${t.brandAlt})`;
  }, [route, t]);

  return (
    <>
      <Header />
      <SafetyStrip />
      {usesData && <SampleBanner />}
      <main id="main" tabIndex={-1} className="focus:outline-none">
        {route.page === "check" && <Check />}
        {route.page === "library" && <Library />}
        {route.page === "drug" && <DrugPage id={route.param ?? ""} />}
        {route.page === "guide" && <Guide />}
        {route.page === "methods" && <Methods />}
        {route.page === "about" && <About />}
        {route.page === "feedback" && <Feedback />}
        {route.page === "notfound" && <NotFound />}
      </main>
      <Footer />
    </>
  );
}
