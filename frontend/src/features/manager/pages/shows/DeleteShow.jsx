import { useState } from "react";
import managerApi from "../../api/managerApi";
import { Modal } from "./ShowUi";
import { dateKey, formatTime12, getError, movieName } from "./ShowUtils";

export default function DeleteShow({ theatreId, show, onClose, onDeleted, notify }) {
    const [deleting, setDeleting] = useState(false);

    const handleDelete = async () => {
        setDeleting(true);
        try {
            await managerApi.deleteShow(theatreId, show.id);
            notify("Show deleted.");
            onDeleted(show.id);
        } catch (err) {
            notify(getError(err, "Could not delete the show."), "error");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <Modal
            title="Delete this show?"
            subtitle={`${movieName(show)} on ${dateKey(show.show_date)} at ${formatTime12(
                show.start_time
            )}`}
            onClose={() => !deleting && onClose()}
        >
            <p className="ms-confirm">
                This removes the show from the timetable. Set the status to Cancelled
                instead if customers have already booked it.
            </p>
            <footer className="ms-form__foot">
                <button
                    type="button"
                    className="ms-btn ms-btn--ghost"
                    onClick={onClose}
                    disabled={deleting}
                >
                    Keep show
                </button>
                <button
                    type="button"
                    className="ms-btn ms-btn--danger-solid"
                    onClick={handleDelete}
                    disabled={deleting}
                >
                    {deleting ? "Deleting…" : "Delete show"}
                </button>
            </footer>
        </Modal>
    );
}