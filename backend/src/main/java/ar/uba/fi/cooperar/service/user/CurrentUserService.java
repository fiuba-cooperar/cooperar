package ar.uba.fi.cooperar.service.user;

import ar.uba.fi.cooperar.domain.user.UserAccount;
import ar.uba.fi.cooperar.repository.organizations.RegistrationRequestRepository;
import ar.uba.fi.cooperar.repository.user.UserAccountRepository;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CurrentUserService {

    private static final Logger log = LoggerFactory.getLogger(CurrentUserService.class);

    private final UserAccountRepository users;
    private final RegistrationRequestRepository requests;

    public CurrentUserService(UserAccountRepository users, RegistrationRequestRepository requests) {
        this.users = users;
        this.requests = requests;
    }

    /** Loads the account with its organizations; the account may have been deleted after the token was issued. */
    @Transactional(readOnly = true)
    public CurrentUser get(UUID userId) {
        UserAccount account = users.findWithOrganizationsById(userId).orElseThrow(AccountNotFoundException::new);
        return new CurrentUser(account, requests.findUnapprovedSentBy(userId));
    }

    /** Changes the name the account goes by; the email is not changed here, since it would need confirming again. */
    @Transactional
    public CurrentUser rename(UUID userId, String firstName, String lastName) {
        UserAccount account = users.findWithOrganizationsById(userId).orElseThrow(AccountNotFoundException::new);
        account.rename(firstName.trim(), lastName.trim());
        log.info("Account {} changed its name", userId);
        return new CurrentUser(account, requests.findUnapprovedSentBy(userId));
    }
}
