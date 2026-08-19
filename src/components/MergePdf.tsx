import { useRef, useState } from "react";
import { PDFDocument } from "pdf-lib";

interface PdfItem {
	id: string;
	file: File;
}

function formatSize(bytes: number) {
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function MergePdf() {
	const [items, setItems] = useState<PdfItem[]>([]);
	const [status, setStatus] = useState<"idle" | "merging" | "error">("idle");
	const [errorMsg, setErrorMsg] = useState("");
	const [isDragging, setIsDragging] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	const addFiles = (fileList: FileList | null) => {
		if (!fileList) return;
		const pdfFiles = Array.from(fileList).filter(
			(f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf"),
		);
		if (pdfFiles.length === 0) return;
		setItems((prev) => [
			...prev,
			...pdfFiles.map((file) => ({ id: crypto.randomUUID(), file })),
		]);
		setStatus("idle");
		setErrorMsg("");
	};

	const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

	const moveItem = (index: number, direction: -1 | 1) => {
		setItems((prev) => {
			const target = index + direction;
			if (target < 0 || target >= prev.length) return prev;
			const next = [...prev];
			[next[index], next[target]] = [next[target], next[index]];
			return next;
		});
	};

	const handleMerge = async () => {
		if (items.length < 2) return;
		setStatus("merging");
		setErrorMsg("");
		try {
			const mergedPdf = await PDFDocument.create();
			for (const { file } of items) {
				const bytes = await file.arrayBuffer();
				const pdf = await PDFDocument.load(bytes);
				const pages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
				for (const page of pages) mergedPdf.addPage(page);
			}
			const mergedBytes = await mergedPdf.save();
			const blob = new Blob([mergedBytes.slice().buffer as ArrayBuffer], {
				type: "application/pdf",
			});
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = "unido.pdf";
			a.click();
			URL.revokeObjectURL(url);
			setStatus("idle");
		} catch (err) {
			console.error(err);
			setErrorMsg(
				"No se pudo unir los PDFs. Verificá que los archivos no estén dañados o protegidos con contraseña.",
			);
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
					Arrastrá tus PDFs acá o hacé clic para elegirlos
				</p>
				<p className="mt-1 text-sm text-slate-500">Podés seleccionar varios a la vez</p>
				<input
					ref={inputRef}
					type="file"
					accept="application/pdf,.pdf"
					multiple
					className="hidden"
					onChange={(e) => addFiles(e.target.files)}
				/>
			</div>

			{items.length > 0 && (
				<ul className="mt-6 space-y-2">
					{items.map((item, index) => (
						<li
							key={item.id}
							className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
						>
							<span className="text-sm text-slate-400">{index + 1}</span>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-medium text-slate-800">
									{item.file.name}
								</p>
								<p className="text-xs text-slate-500">{formatSize(item.file.size)}</p>
							</div>
							<button
								type="button"
								onClick={() => moveItem(index, -1)}
								disabled={index === 0}
								className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
								aria-label="Subir"
							>
								↑
							</button>
							<button
								type="button"
								onClick={() => moveItem(index, 1)}
								disabled={index === items.length - 1}
								className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
								aria-label="Bajar"
							>
								↓
							</button>
							<button
								type="button"
								onClick={() => removeItem(item.id)}
								className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
								aria-label="Quitar"
							>
								✕
							</button>
						</li>
					))}
				</ul>
			)}

			{errorMsg && (
				<p className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
					{errorMsg}
				</p>
			)}

			<div className="mt-6 flex items-center gap-4">
				<button
					type="button"
					onClick={handleMerge}
					disabled={items.length < 2 || status === "merging"}
					className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
				>
					{status === "merging" ? "Uniendo..." : "Unir y descargar"}
				</button>
				{items.length === 1 && (
					<p className="text-sm text-slate-500">Agregá al menos 2 PDFs para unir.</p>
				)}
			</div>
		</div>
	);
}
