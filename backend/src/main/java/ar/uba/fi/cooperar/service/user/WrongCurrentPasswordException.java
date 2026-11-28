package ar.uba.fi.cooperar.service.user;

/** A 400 rather than a 401: the session is valid, and a 401 would make the client sign the person out. */
public class WrongCurrentPasswordException extends RuntimeException {

    public WrongCurrentPasswordException() {
        super("The current password is incorrect");
    }
}
