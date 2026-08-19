import { useRef, useState } from "react";
import imageCompression from "browser-image-compression";

type Level = "high" | "balanced" | "max";

const LEVELS: Record<Level, { label: string; maxSizeMB: number; maxWidthOrHeight: number }> = {
	high: { label: "Alta calidad", maxSizeMB: 2, maxWidthOrHeight: 4096 },
	balanced: { label: "Equilibrado", maxSizeMB: 1, maxWidthOrHeight: 2560 },
	max: { label: "Máxima compresión", maxSizeMB: 0.4, maxWidthOrHeight: 1920 },
};

interface ImageItem {
	id: string;
	file: File;
	status: "pending" | "compressing" | "done" | "error";
	resultBlob?: Blob;
	errorMsg?: string;
}

function formatSize(bytes: number) {
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function downloadBlob(blob: Blob, filename: string) {
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = filename;
	a.click();
	URL.revokeObjectURL(url);
}

export default function CompressImages() {
	const [items, setItems] = useState<ImageItem[]>([]);
	const [level, setLevel] = useState<Level>("balanced");
	const [isDragging, setIsDragging] = useState(false);
	const [isCompressing, setIsCompressing] = useState(false);
	const inputRef = useRef<HTMLInputElement>(null);

	const addFiles = (fileList: FileList | null) => {
		if (!fileList) return;
		const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith("image/"));
		if (imageFiles.length === 0) return;
		setItems((prev) => [
			...prev,
			...imageFiles.map((file) => ({ id: crypto.randomUUID(), file, status: "pending" as const })),
		]);
	};

	const removeItem = (id: string) => setItems((prev) => prev.filter((i) => i.id !== id));

	const compressAll = async () => {
		setIsCompressing(true);
		const { maxSizeMB, maxWidthOrHeight } = LEVELS[level];

		await Promise.all(
			items
				.filter((i) => i.status !== "done")
				.map(async (item) => {
					setItems((prev) =>
						prev.map((i) => (i.id === item.id ? { ...i, status: "compressing" } : i)),
					);
					try {
						const resultBlob = await imageCompression(item.file, {
							maxSizeMB,
							maxWidthOrHeight,
							useWebWorker: true,
						});
						setItems((prev) =>
							prev.map((i) =>
								i.id === item.id ? { ...i, status: "done", resultBlob } : i,
							),
						);
					} catch (err) {
						console.error(err);
						setItems((prev) =>
							prev.map((i) =>
								i.id === item.id
									? {
											...i,
											status: "error",
											errorMsg: "No se pudo comprimir esta imagen.",
										}
									: i,
							),
						);
					}
				}),
		);

		setIsCompressing(false);
	};

	const pendingCount = items.filter((i) => i.status === "pending" || i.status === "error").length;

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
					Arrastrá tus imágenes acá o hacé clic para elegirlas
				</p>
				<p className="mt-1 text-sm text-slate-500">JPG, PNG o WebP — podés elegir varias</p>
				<input
					ref={inputRef}
					type="file"
					accept="image/jpeg,image/png,image/webp"
					multiple
					className="hidden"
					onChange={(e) => addFiles(e.target.files)}
				/>
			</div>

			<div className="mt-6 flex flex-wrap items-center gap-3">
				<span className="text-sm font-medium text-slate-700">Nivel de compresión:</span>
				<div className="flex gap-2">
					{(Object.keys(LEVELS) as Level[]).map((key) => (
						<button
							key={key}
							type="button"
							onClick={() => setLevel(key)}
							className={`rounded-full px-3 py-1 text-sm font-medium transition ${
								level === key
									? "bg-indigo-600 text-white"
									: "bg-slate-100 text-slate-600 hover:bg-slate-200"
							}`}
						>
							{LEVELS[key].label}
						</button>
					))}
				</div>
			</div>

			{items.length > 0 && (
				<ul className="mt-6 space-y-2">
					{items.map((item) => (
						<li
							key={item.id}
							className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3"
						>
							<div className="min-w-0 flex-1">
								<p className="truncate text-sm font-medium text-slate-800">
									{item.file.name}
								</p>
								<p className="text-xs text-slate-500">
									{formatSize(item.file.size)}
									{item.status === "done" && item.resultBlob && (
										<>
											{" "}
											→ {formatSize(item.resultBlob.size)}{" "}
											<span className="text-emerald-600">
												(-
												{Math.round(
													(1 - item.resultBlob.size / item.file.size) * 100,
												)}
												%)
											</span>
										</>
									)}
									{item.status === "compressing" && " · comprimiendo..."}
									{item.status === "error" && (
										<span className="text-red-600"> · {item.errorMsg}</span>
									)}
								</p>
							</div>

							{item.status === "done" && item.resultBlob && (
								<button
									type="button"
									onClick={() =>
										downloadBlob(item.resultBlob!, `comprimido-${item.file.name}`)
									}
									className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
								>
									Descargar
								</button>
							)}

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

			<div className="mt-6 flex items-center gap-4">
				<button
					type="button"
					onClick={compressAll}
					disabled={items.length === 0 || pendingCount === 0 || isCompressing}
					className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
				>
					{isCompressing ? "Comprimiendo..." : "Comprimir"}
				</button>
			</div>
		</div>
	);
}
