// src/graphql/mutations.ts
import { gql } from "urql";

export const CREATE_PLAYLIST_MUTATION = gql`
  mutation CreatePlaylist(
    $name: String!
    $description: String
    $isPublic: Boolean
  ) {
    createPlaylist(
      name: $name
      description: $description
      isPublic: $isPublic
    ) {
      playlist {
        id
        name
        description
        coverImage
        trackCount
        durationLabel
        isPublic
      }
    }
  }
`;

export const UNLIKE_TRACK_MUTATION = gql`
  mutation UnlikeTrack($trackId: ID!) {
    unlikeTrack(trackId: $trackId) {
      success
    }
  }
`;
