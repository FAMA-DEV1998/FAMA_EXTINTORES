import { useCallback, useEffect, useRef, useState } from "react";
import type { Socket } from "socket.io-client";
import type { EmpresaItem, EmpresaData, Extintor, WorkerView as View } from "../../../types";
import { emptyEmpresa } from "../../../utils/empresas";

export function useEmpresaWorker(
    socket: Socket | null,
    setView: (v: View) => void,
    showToast: (msg: string, type?: "ok" | "err") => void,
    setSaving: (v: boolean) => void
) {
    const [empresas, setEmpresas] = useState<EmpresaItem[]>([]);
    /** Si ya llegó la lista al menos una vez (para no mostrar «no hay empresas» mientras carga). */
    const [empresasCargadas, setEmpresasCargadas] = useState(false);
    const [activeId, setActiveId] = useState("");
    const activeIdRef = useRef("");
    const [empresa, setEmpresa] = useState<EmpresaData>(emptyEmpresa());
    const [extintores, setExtintores] = useState<Extintor[]>([]);
    const [extintoresGlobal, setExtintoresGlobal] = useState<Extintor[]>([]);
    const [activeSedeId, setActiveSedeId] = useState<string | null>(null);
    const activeSedeIdRef = useRef<string | null>(null);

    const changeActiveId = useCallback((name: string) => {
        // Al cambiar de empresa (o empezar una nueva) la sede de la empresa anterior ya no aplica.
        // Si se conservaba, los servicios y extintores nuevos quedaban guardados en una sede de otra empresa.
        if (name !== activeIdRef.current) {
            activeSedeIdRef.current = null;
            setActiveSedeId(null);
        }
        activeIdRef.current = name;
        setActiveId(name);
    }, []);

    useEffect(() => {
        if (!socket) return;

        const onEmpresaList = (list: EmpresaItem[]) => {
            setEmpresas(list);
            setEmpresasCargadas(true);
            if (activeIdRef.current) {
                const stillExists = list.some((e) => e.id === activeIdRef.current);
                if (!stillExists) {
                    changeActiveId("");
                    setView("home");
                    showToast("La empresa activa fue eliminada", "err");
                }
            }
        };

        const onEmpresaDataUpdated = (data: EmpresaData) => {
            if (data.id === activeIdRef.current) setEmpresa((p) => ({ ...p, ...data }));
            setEmpresas((prev) => prev.map((e) => e.id === data.id ? { ...e, razonSocial: data.razonSocial || e.razonSocial } : e));
        };

        const onEmpresaData = (data: EmpresaData) => {
            if (data.id === activeIdRef.current) setEmpresa({ ...emptyEmpresa(), ...data });
        };

        const onExtintorUpdated = ({ id, rows }: { id: string; rows: Extintor[] }) => {
            if (id !== activeIdRef.current) return;
            const scoped = activeSedeIdRef.current
                ? rows.filter((r) => r.sedeId === activeSedeIdRef.current)
                : rows;
            setExtintores(scoped);
        };

        const onExtintorUpdatedGlobal = ({ id, rows }: { id: string; rows: Extintor[] }) => {
            if (id === activeIdRef.current) setExtintoresGlobal(rows);
        };

        socket.on("empresa:list", onEmpresaList);
        socket.on("empresa:data:updated", onEmpresaDataUpdated);
        socket.on("empresa:data", onEmpresaData);
        socket.on("extintor:updated", onExtintorUpdated);
        socket.on("extintor:updated:global", onExtintorUpdatedGlobal);

        const onReconexion = () => {
            const id = activeIdRef.current;
            if (!id) return;
            socket.emit("empresa:get", { id });
            socket.emit("extintor:list", activeSedeIdRef.current ? { id, sedeId: activeSedeIdRef.current } : { id });
            socket.emit("extintor:listGlobal", { id });
        };
        socket.on("connect", onReconexion);

        // El servidor manda la lista al conectar, pero puede llegar antes de que esta pantalla
        // esté escuchando. Se pide otra vez ahora que ya escucha (y en cada reconexión).
        const pedirLista = () => socket.emit("empresa:list");
        pedirLista();
        socket.on("connect", pedirLista);

        return () => {
            socket.off("empresa:list", onEmpresaList);
            socket.off("empresa:data:updated", onEmpresaDataUpdated);
            socket.off("empresa:data", onEmpresaData);
            socket.off("extintor:updated", onExtintorUpdated);
            socket.off("extintor:updated:global", onExtintorUpdatedGlobal);
            socket.off("connect", onReconexion);
            socket.off("connect", pedirLista);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [socket, changeActiveId]);

    const selectEmpresa = (id: string) => {
        if (!socket) return;
        changeActiveId(id);
        activeSedeIdRef.current = null;
        setActiveSedeId(null);
        socket.emit("empresa:get", { id });
        socket.emit("extintor:list", { id });
        socket.emit("extintor:listGlobal", { id });
        setView("todos");
    };

    const changeActiveSede = (sedeId: string | null) => {
        activeSedeIdRef.current = sedeId;
        setActiveSedeId(sedeId);
        if (!socket || !activeIdRef.current) return;
        socket.emit("extintor:list", sedeId ? { id: activeIdRef.current, sedeId } : { id: activeIdRef.current });
    };

    const handleEmpresaSave = () => {
        if (!socket) return;
        setSaving(true);
        const payload = { ...empresa, ...(activeIdRef.current ? { id: activeIdRef.current } : {}) };
        socket.emit("empresa:save", payload, (res: any) => {
            setSaving(false);
            if (res?.success) {
                showToast("Empresa guardada");
                changeActiveId(res.id);
                socket.emit("extintor:list", { id: res.id });
                socket.emit("extintor:listGlobal", { id: res.id });
                setView("todos");
            } else showToast(res?.error || "Error al guardar", "err");
        });
    };

    return {
        empresas,
        empresasCargadas,
        activeId,
        activeIdRef,
        empresa,
        setEmpresa,
        extintores,
        extintoresGlobal,
        activeSedeId,
        changeActiveSede,
        changeActiveId,
        selectEmpresa,
        handleEmpresaSave,
    };
}
