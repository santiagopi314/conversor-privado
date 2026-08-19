import { useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import pdfjsWorker from "pdfjs-dist/build/pdf.worker.mjs?url";

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

type Format = "png" | "jpeg";
type Resolution = "low" | "medium" | "high";

const RESOLUTIONS: Record<Resolution, { label: string; scale: number }> = {
	low: { label: "Baja", scale: 1 },
	medium: { label: "Media", scale: 1.5 },
	high: { label: "Alta", scale: 2.5 },
};

interface PageImage {
	pageNumber: number;
	dataUrl: string;
	blob: Blob;
}

function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}

export default function PdfToImages() {
	const [file, setFile] = useState<File | null>(null);
	const [format, setFormat] = useState<Format>("png");
	const [resolution, setResolution] = useState<Resolution>("medium");
	const [pages, setPages] = useState<PageImage[]>([]);
	const [status, setStatus] = useState<"idle" | "processing" | "error">("idle");
	const [errorMsg, setErrorMsg] = useState("");
	const [isDragging, setIsDragging] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	const pickFile = (fileList: FileList | null) => {
		if (!fileList || fileList.length === 0) return;
		const picked = fileList[0];
		if (picked.type !== "application/pdf" && !picked.name.toLowerCase().endsWith(".pdf")) return;
		setFile(picked);
		setPages([]);
		setStatus("idle");
		setErrorMsg("");
	};

	const convert = async () => {
		if (!file) return;
		setStatus("processing");
		setErrorMsg("");
		setPages([]);
		try {
			const bytes = await file.arrayBuffer();
			const pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
			const scale = RESOLUTIONS[resolution].scale;
			const results: PageImage[] = [];

			for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
				const page = await pdf.getPage(pageNumber);
				const viewport = page.getViewport({ scale });
				const canvas = document.createElement("canvas");
				canvas.width = viewport.width;
				canvas.height = viewport.height;
				const ctx = canvas.getContext("2d");
				if (!ctx) throw new Error("No se pudo crear el contexto de canvas.");
				await page.render({ canvas, canvasContext: ctx, viewport }).promise;

				const mimeType = format === "png" ? "image/png" : "image/jpeg";
				const blob: Blob = await new Promise((resolve, reject) => {
					canvas.toBlob(
						(b) => (b ? resolve(b) : reject(new Error("No se pudo generar la imagen."))),
						mimeType,
						0.92,
					);
				});
				results.push({ pageNumber, dataUrl: canvas.toDataURL(mimeType), blob });
			}

			setPages(results);
			setStatus("idle");
		} catch (err) {
			console.error(err);
			setErrorMsg(
				"No se pudo procesar el PDF. Verificá que no esté dañado o protegido con contraseña.",
			);
			setStatus("error");
		}
	};

	const baseName = file ? file.name.replace(/\.pdf$/i, "") : "pagina";

	return (
		<div>
			<div
				onClick={() => inputRef.current?.click()}
				onDragOver={(e) => {
					e.preventDefault();
					setIsDragging(true);
				}}
				onDragLeave={() => setIsDragging(false)}
				onDrop={(e) => {
					e.preventDefault();
					setIsDragging(false);
					pickFile(e.dataTransfer.files);
				}}
				className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition ${
					isDragging
						? "border-indigo-400 bg-indigo-50"
						: "border-slate-300 hover:border-indigo-300 hover:bg-slate-50"
				}`}
			>
				<p className="font-medium text-slate-700">
					{file ? file.name : "Arrastrá tu PDF acá o hacé clic para elegirlo"}
				</p>
				<p className="mt-1 text-sm text-slate-500">
					{file ? "Hacé clic para elegir otro archivo" : "Un archivo PDF a la vez"}
				</p>
				<input
					ref={inputRef}
					type="file"
					accept="application/pdf,.pdf"
					className="hidden"
					onChange={(e) => pickFile(e.target.files)}
				/>
			</div>

			<div className="mt-6 flex flex-wrap items-center gap-6">
				<div className="flex items-center gap-2">
					<span className="text-sm font-medium text-slate-700">Formato:</span>
					<div className="flex gap-2">
						{(["png", "jpeg"] as Format[]).map((f) => (
							<button
								key={f}
								type="button"
								onClick={() => setFormat(f)}
								className={`rounded-full px-3 py-1 text-sm font-medium transition ${
									format === f
										? "bg-indigo-600 text-white"
										: "bg-slate-100 text-slate-600 hover:bg-slate-200"
								}`}
							>
								{f.toUpperCase()}
							</button>
						))}
					</div>
				</div>

				<div className="flex items-center gap-2">
					<span className="text-sm font-medium text-slate-700">Resolución:</span>
					<div className="flex gap-2">
						{(Object.keys(RESOLUTIONS) as Resolution[]).map((key) => (
							<button
								key={key}
								type="button"
								onClick={() => setResolution(key)}
								className={`rounded-full px-3 py-1 text-sm font-medium transition ${
									resolution === key
										? "bg-indigo-600 text-white"
										: "bg-slate-100 text-slate-600 hover:bg-slate-200"
								}`}
							>
								{RESOLUTIONS[key].label}
							</button>
						))}
					</div>
				</div>
			</div>

			{errorMsg && (
				<p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{errorMsg}</p>
			)}

			<div className="mt-6">
				<button
					type="button"
					onClick={convert}
					disabled={!file || status === "processing"}
					className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
				>
					{status === "processing" ? "Procesando..." : "Convertir"}
				</button>
			</div>

			{pages.length > 0 && (
				<ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3">
					{pages.map((page) => (
						<li
							key={page.pageNumber}
							className="overflow-hidden rounded-lg border border-slate-200 bg-white"
						>
							<img
								src={page.dataUrl}
								alt={`Página ${page.pageNumber}`}
								className="w-full border-b border-slate-100"
							/>
							<div className="flex items-center justify-between px-3 py-2">
								<span className="text-xs text-slate-500">Pág. {page.pageNumber}</span>
								<button
									type="button"
									onClick={() =>
										downloadBlob(
											page.blob,
											`${baseName}-pagina-${page.pageNumber}.${format === "jpeg" ? "jpg" : "png"}`,
										)
									}
									className="rounded bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
								>
									Descargar
								</button>
							</div>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}
