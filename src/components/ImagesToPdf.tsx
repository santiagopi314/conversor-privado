import { useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";

interface ImageItem {
	id: string;
	file: File;
	previewUrl: string;
}

const PAGE_WIDTH = 595.28; // A4 at 72dpi
const PAGE_HEIGHT = 841.89;
const MARGIN = 36;

function formatSize(bytes: number) {
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ImagesToPdf() {
	const [items, setItems] = useState<ImageItem[]>([]);
	const [status, setStatus] = useState<"idle" | "building" | "error">("idle");
	const [errorMsg, setErrorMsg] = useState("");
	const [isDragging, setIsDragging] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	const addFiles = (fileList: FileList | null) => {
		if (!fileList) return;
		const imageFiles = Array.from(fileList).filter(
			(f) => f.type === "image/jpeg" || f.type === "image/png",
		);
		if (imageFiles.length === 0) return;
		setItems((prev) => [
			...prev,
			...imageFiles.map((file) => ({
				id: crypto.randomUUID(),
				file,
				previewUrl: URL.createObjectURL(file),
			})),
		]);
		setStatus("idle");
		setErrorMsg("");
	};

	const removeItem = (id: string) =>
		setItems((prev) => {
			const target = prev.find((i) => i.id === id);
			if (target) URL.revokeObjectURL(target.previewUrl);
			return prev.filter((i) => i.id !== id);
		});

	const moveItem = (index: number, direction: -1 | 1) => {
		setItems((prev) => {
			const target = index + direction;
			if (target < 0 || target >= prev.length) return prev;
			const next = [...prev];
			[next[index], next[target]] = [next[target], next[index]];
			return next;
		});
	};

	const buildPdf = async () => {
		if (items.length === 0) return;
		setStatus("building");
		setErrorMsg("");
		try {
			const pdfDoc = await PDFDocument.create();

			for (const { file } of items) {
				const bytes = await file.arrayBuffer();
				const image =
					file.type === "image/png"
						? await pdfDoc.embedPng(bytes)
						: await pdfDoc.embedJpg(bytes);

				const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);
				const maxWidth = PAGE_WIDTH - MARGIN * 2;
				const maxHeight = PAGE_HEIGHT - MARGIN * 2;
				const scale = Math.min(maxWidth / image.width, maxHeight / image.height, 1);
				const drawWidth = image.width * scale;
				const drawHeight = image.height * scale;

				page.drawImage(image, {
					x: (PAGE_WIDTH - drawWidth) / 2,
					y: (PAGE_HEIGHT - drawHeight) / 2,
					width: drawWidth,
					height: drawHeight,
				});
			}

			const pdfBytes = await pdfDoc.save();
			const blob = new Blob([pdfBytes.slice().buffer as ArrayBuffer], {
				type: "application/pdf",
			});
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = "imagenes.pdf";
			a.click();
			URL.revokeObjectURL(url);
			setStatus("idle");
		} catch (err) {
			console.error(err);
			setErrorMsg("No se pudo generar el PDF. Verificá que las imágenes no estén dañadas.");
			setStatus("error");
		}
	};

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
					addFiles(e.dataTransfer.files);
				}}
				className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition ${
					isDragging
						? "border-indigo-400 bg-indigo-50"
						: "border-slate-300 hover:border-indigo-300 hover:bg-slate-50"
				}`}
			>
				<p className="font-medium text-slate-700">
					Arrastrá tus fotos acá o hacé clic para elegirlas
				</p>
				<p className="mt-1 text-sm text-slate-500">JPG o PNG — podés seleccionar varias</p>
				<input
					ref={inputRef}
					type="file"
					accept="image/jpeg,image/png"
					multiple
					className="hidden"
					onChange={(e) => addFiles(e.target.files)}
				/>
			</div>

			{items.length > 0 && (
				<ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3">
					{items.map((item, index) => (
						<li
							key={item.id}
							className="overflow-hidden rounded-lg border border-slate-200 bg-white"
						>
							<div className="relative">
								<img
									src={item.previewUrl}
									alt={item.file.name}
									className="h-32 w-full border-b border-slate-100 object-cover"
								/>
								<span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-medium text-white">
									{index + 1}
								</span>
							</div>
							<div className="px-3 py-2">
								<p className="truncate text-xs font-medium text-slate-700">
									{item.file.name}
								</p>
								<p className="text-xs text-slate-500">{formatSize(item.file.size)}</p>
								<div className="mt-2 flex items-center gap-1">
									<button
										type="button"
										onClick={() => moveItem(index, -1)}
										disabled={index === 0}
										className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
										aria-label="Mover antes"
									>
										↑
									</button>
									<button
										type="button"
										onClick={() => moveItem(index, 1)}
										disabled={index === items.length - 1}
										className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
										aria-label="Mover después"
									>
										↓
									</button>
									<button
										type="button"
										onClick={() => removeItem(item.id)}
										className="ml-auto rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
										aria-label="Quitar"
									>
										✕
									</button>
								</div>
							</div>
						</li>
					))}
				</ul>
			)}

			{errorMsg && (
				<p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{errorMsg}</p>
			)}

			<div className="mt-6">
				<button
					type="button"
					onClick={buildPdf}
					disabled={items.length === 0 || status === "building"}
					className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
				>
					{status === "building" ? "Generando PDF..." : "Crear PDF y descargar"}
				</button>
			</div>
		</div>
	);
}
