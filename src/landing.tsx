import { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ChartNoAxesGantt as Brand,
  Minus,
  Plus,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "./landing.css";
import { initial, report } from "./domain";

const params = new URLSearchParams(location.search);
const vi = params.has("lang")
  ? params.get("lang") === "vi"
  : document.referrer.split("?")[0].endsWith("/vi.html") ||
    navigator.language.startsWith("vi");
const t = (en: string, vn: string) => (vi ? vn : en);
document.documentElement.lang = t("en", "vi");
const source = "https://github.com/Anhvu1107/tracepath-planner";
const guide = source + "#run-locally";
const publicPage = import.meta.env.MODE === "overview";
const enter = publicPage ? guide : "./app.html";
const flip = () => {
  const url = new URL(location.href);
  url.searchParams.set("lang", vi ? "en" : "vi");
  location.assign(url);
};
const product = "Tracepath";
const openText = t("Build a plan", "Lập kế hoạch");
function Action() {
  return (
    <a className="action" data-open href={enter}>
      {publicPage ? t("Run locally", "Hướng dẫn chạy") : openText}
      <ArrowRight size={19} />
    </a>
  );
}
const mark = (
  <a href="#start" className="wordmark">
    <Brand size={28} strokeWidth={2.25} />
    {product}
  </a>
);
function Header() {
  return (
    <header id="start">
      <nav className="wrap" aria-label={t("Main", "Điều hướng")}>
        {mark}
        <div className="links">
          <a href="#features">{t("Planning tools", "Công cụ")}</a>
          <button
            className="lang"
            onClick={flip}
            aria-label={t("Tiếng Việt", "English")}
          >
            {t("VI", "EN")}
          </button>
          <a className="sign" href={publicPage ? source : enter}>
            {publicPage ? t("Source", "Mã nguồn") : t("Sign in", "Đăng nhập")}
            <ArrowUpRight size={16} />
          </a>
        </div>
      </nav>
    </header>
  );
}
function Foot() {
  return (
    <footer className="wrap">
      {mark}
      <span>
        {t("Interactive preview · Sample data", "Xem thử · Dữ liệu mẫu")}
      </span>
      <a href={source}>
        GitHub <ArrowUpRight size={15} />
      </a>
    </footer>
  );
}
const labels = [
  "Khảo sát",
  "Luồng sử dụng",
  "Đặc tả API",
  "Làm giao diện",
  "Dịch vụ",
  "Tích hợp",
  "Ghi chú",
  "Phát hành",
];
function Landing() {
  const [days, set] = useState(6);
  const { rows, duration } = report({
    tasks: initial.tasks.map((task) =>
      task.id === 4 ? { ...task, days } : task,
    ),
  });
  const unit = t("days", "ngày");
  return (
    <>
      <Header />
      <main className="wrap">
        <div className="intro">
          <h1>
            {t("What moves the", "Điều gì làm trễ")}{" "}
            <em>{t("deadline?", "tiến độ?")}</em>
          </h1>
          <div>
            <p>
              {t(
                "Change one estimate and see when the project lands. Tracepath connects tasks and highlights the work that sets the finish date.",
                "Thử đổi thời lượng một việc để xem dự án kết thúc khi nào. Tracepath kết nối các công việc và đánh dấu những việc quyết định ngày hoàn thành.",
              )}
            </p>
            <Action />
          </div>
        </div>
        <figure>
          <figcaption>
            <div className="project">
              <span className="kicker">
                {t("Release plan", "Lịch phát hành")}
              </span>
              <strong aria-live="polite" data-result>
                {duration} {unit}
              </strong>
            </div>
            <div className="key">
              <span>{t("Critical path", "Đường găng")}</span>
              <span>{t("Has slack", "Có dự phòng")}</span>
            </div>
            <div className="edit">
              <b>{t("UI implementation", labels[3])}</b>
              <div>
                <button
                  aria-label={t("Remove one day", "Giảm một ngày")}
                  onClick={() => set(days - 1)}
                  disabled={days <= 4}
                >
                  <Minus size={18} />
                </button>
                <output>
                  {days} {unit}
                </output>
                <button
                  data-try
                  aria-label={t("Add one day", "Tăng một ngày")}
                  onClick={() => set(days + 1)}
                  disabled={days >= 10}
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
          </figcaption>
          <div className="gantt">
            <div className="row scale">
              <span>{t("Task / Day", "Công việc / Ngày")}</span>
              <div>
                {Array.from({ length: 21 }, (_, i) => (
                  <small key={i}>{i + 1}</small>
                ))}
              </div>
            </div>
            {rows.map(({ title, id, start, days, slack }, i) => (
              <div key={id} className="row">
                <span>{t(title, labels[i])}</span>
                <div>
                  <div
                    className={slack ? "bar" : "bar critical"}
                    style={{ gridColumn: start + 1 + " / span " + days }}
                    role="img"
                    aria-label={
                      t("Day ", "Ngày ") +
                      (start + 1) +
                      " – " +
                      (start + days) +
                      (slack
                        ? t(", has slack", ", có dự phòng")
                        : t(", critical", ", thuộc đường găng"))
                    }
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </figure>
        <section id="features">
          <article>
            <small>01</small>
            <h2>{t("Link tasks", "Liên kết công việc")}</h2>
            <p>
              {t(
                "Set prerequisites for each task. Tracepath checks for loops before the plan is saved.",
                "Chọn các việc phải xong trước khi bắt đầu. Tracepath kiểm tra vòng lặp trước khi lưu.",
              )}
            </p>
          </article>
          <article>
            <small>02</small>
            <h2>{t("Find the critical path", "Tìm đường găng")}</h2>
            <p>
              {t(
                "See which tasks have no spare time and how much others can move without delaying release.",
                "Xem việc nào không được trễ và các việc khác có thể lùi bao lâu mà vẫn kịp phát hành.",
              )}
            </p>
          </article>
          <article>
            <small>03</small>
            <h2>{t("Preview changes", "Xem trước thay đổi")}</h2>
            <p>
              {t(
                "Compare a draft with the current plan to spot downstream changes before you commit.",
                "So sánh bản nháp với kế hoạch hiện tại để biết việc nào sẽ dời lịch trước khi lưu.",
              )}
            </p>
          </article>
        </section>
      </main>
      <Foot />
    </>
  );
}

createRoot(document.getElementById("root")!).render(<Landing />);
