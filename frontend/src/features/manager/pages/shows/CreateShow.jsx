import { useState } from "react";
import managerApi from "../../api/managerApi";
import ShowComposer from "./ShowComposer";
import { EMPTY_FORM, buildPayload, getError } from "./ShowUtils";

export default function CreateShow({
    theatreId,
    movies = [],
    screens = [],
    shows = [],
    language ,
    onClose,
    onCreated,
    notify,
}) {
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (form, categories) => {
        setSaving(true);
        try {
            await managerApi.createShow(theatreId, buildPayload(form, categories));
            notify("Show scheduled.");
            onCreated();
        } catch (err) {
            notify(getError(err, "Could not schedule the show."), "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <ShowComposer
            theatreId={theatreId}
            initial={EMPTY_FORM}
            mode="create"
            saving={saving}
            movies={movies}
            screens={screens}
            language = {language}
            shows={shows}
            onSubmit={handleSubmit}
            onClose={onClose}
        />
    );
}