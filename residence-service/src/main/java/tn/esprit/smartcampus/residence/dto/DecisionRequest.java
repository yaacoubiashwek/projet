package tn.esprit.smartcampus.residence.dto;

import jakarta.validation.constraints.Size;

/** Optional comment a manager adds when approving/rejecting or terminating. */
public record DecisionRequest(@Size(max = 500) String note) {
}
