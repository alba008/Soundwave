// src/graphql/queries.ts
import { gql } from "urql";

export const TRACKS_QUERY = gql`
  query Tracks {
    tracks {
      id
      title
      description
      genre
      audioFile
      coverImage
      likesCount
      commentsCount
      owner {
        id
        username
      }
    }
  }
`;

export const TRACK_QUERY = gql`
  query Track($id: ID!) {
    track(id: $id) {
      id
      title
      description
      genre
      audioFile
      coverImage
      owner {
        id
        username
      }
    }
  }
`;

export const LIBRARY_QUERY = gql`
  query Library {
    myPlaylists {
      id
      name
      description
      coverImage
      trackCount
      durationLabel
      isPublic
    }
    likedTracks {
      id
      title
      genre
      audioFile
      coverImage
      owner {
        id
        username
      }
      playsCount
      likedAt
    }
    listeningHistory {
      id
      title
      genre
      audioFile
      coverImage
      owner {
        id
        username
      }
      playsCount
      lastPlayedAt
    }
  }
`;

/** Playlist detail with tracks */
export const PLAYLIST_QUERY = gql`
  query Playlist($id: ID!) {
    playlist(id: $id) {
      id
      name
      description
      coverImage
      isPublic
      trackCount
      durationLabel
      tracks {
        id
        title
        genre
        audioFile
        coverImage
        owner {
          id
          username
        }
        playsCount
      }
    }
  }
`;

export const CREATOR_TRACKS_QUERY = gql`
  query CreatorTracks($userId: ID!) {
    tracksByUser(userId: $userId) {
      id
      title
      description
      genre
      audioFile
      coverImage
      likesCount
      commentsCount
      owner {
        id
        username
      }
    }
  }
`;
