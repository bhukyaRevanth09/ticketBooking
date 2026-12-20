import { useEffect, useState } from "react";
import managerApi from "../../api/managerApi";
import { Modal } from "./ShowUi";
import ShowComposer from "./ShowComposer";
import { buildPayload, formFromShow, getError, normalizeShow, toOne } from "./ShowUtils";

export default function UpdateShow({
    theatreId,
    show,
    movies = [],
    screens = [],
    shows = [],
    onClose,
    onUpdated,
    notify,
}) {
    const [current, setCurrent] = useState(show);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // fetch the latest copy of the show before editing
    useEffect(() => {
        let ignore = false;

        (async () => {
            try {
                const body = await managerApi.getShowById(theatreId, show.id);
                if (!ignore) setCurrent(normalizeShow({ ...show, ...toOne(body) }));
            } catch {
                /* fall back to the copy from the list */
            } finally {
                if (!ignore) setLoading(false);
            }
        })();

        return () => {
            ignore = true;
        };
    }, [theatreId, show]);

    const handleSubmit = async (form, categories) => {
        setSaving(true);
        try {
            await managerApi.updateShow(theatreId, show.id, buildPayload(form, categories));
            notify("Show updated.");
            onUpdated();
        } catch (err) {
            notify(getError(err, "Could not update the show."), "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <Modal title="Edit show" subtitle="Loading show details…" onClose={onClose}>
                <p className="ms-confirm">One moment…</p>
            </Modal>
        );
    }

    return (
        <ShowComposer
            theatreId={theatreId}
            initial={formFromShow(current)}
            mode="edit"
            saving={saving}
            movies={movies}
            language= {show.language || ""}
            screens={screens}
            shows={shows}
            excludeId={show.id}
            onSubmit={handleSubmit}
            onClose={onClose}
        />
    );
}